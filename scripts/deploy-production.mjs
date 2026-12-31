// Deploys origin/main to kichbansat.vn from this machine, for as long as the GitHub workflow
// (.github/workflows/deploy.yml) is off. Same steps, same order.
//
//   pnpm deploy:production --check     every step except the ones that change production
//   pnpm deploy:production             asks before it changes anything
//   pnpm deploy:production --yes       does not ask
//   pnpm deploy:production --migrate   also applies new migrations to kbs-prod
//
// It builds in a fresh checkout without .env.local: a build in the project folder reads the dev
// database, which is how demo content reached the live site on 30/12/2026.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import dotenv from "dotenv";
import { ciPassed, filesContaining, fitsFreePlan, productionEnv } from "./production-release.mjs";

const MEDIA_WORKER = "workers/media-processor";
const { values: options } = parseArgs({
  options: { check: { type: "boolean" }, yes: { type: "boolean" }, migrate: { type: "boolean" } },
});

const say = (message) => console.info(`\n▸ ${message}`);

/** Runs a command and stops the release if it fails. Returns its output when `capture` is set. */
function run(command, args, { cwd, env = process.env, capture = false } = {}) {
  const result = spawnSync(command, args, { cwd, env, encoding: "utf8", stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit", maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) {
    if (capture) console.error(result.stdout ?? "", result.stderr ?? "");
    throw new Error(`Lệnh "${command} ${args.slice(0, 3).join(" ")}" lỗi. Dừng.`);
  }
  return capture ? result.stdout : "";
}
const git = (...args) => run("git", args, { capture: true }).trim();

async function liveVersion(siteUrl) {
  const response = await fetch(new URL("/api/health", siteUrl), { signal: AbortSignal.timeout(15_000) });
  return await response.json();
}

async function confirm(question, expected) {
  if (options.yes) return;
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const cancel = new AbortController();
  prompt.on("SIGINT", () => cancel.abort());
  const answer = await prompt.question(`\n${question} Gõ "${expected}" để tiếp tục: `, { signal: cancel.signal }).catch(() => "");
  prompt.close();
  if (answer.trim() !== expected) throw new Error("Đã huỷ ở bước xác nhận.");
}

async function release(checkout) {
  if (!options.check && !options.yes && !process.stdin.isTTY) {
    throw new Error("Cần xác nhận trước khi deploy: chạy trong terminal, hoặc thêm --yes.");
  }
  const settings = dotenv.parse(readFileSync(".env.kbs-prod.local"));
  const devSupabaseUrl = dotenv.parse(readFileSync(".env.local")).NEXT_PUBLIC_SUPABASE_URL;
  const env = productionEnv(settings, devSupabaseUrl, process.env);
  const siteUrl = env.SITE_URL;
  const inCheckout = { cwd: checkout, env };

  say("Kiểm tra CI của main");
  run("git", ["fetch", "--quiet", "origin", "main"]);
  const commit = git("rev-parse", "origin/main");
  const runs = JSON.parse(run("gh", ["run", "list", "--workflow", "CI", "--commit", commit, "--json", "headSha,event,status,conclusion"], { capture: true }));
  if (!ciPassed(runs, commit)) throw new Error(`CI của main (${commit.slice(0, 7)}) chưa xanh. Dừng.`);

  const live = await liveVersion(siteUrl).catch(() => ({}));
  const liveIsKnown = spawnSync("git", ["merge-base", "--is-ancestor", String(live.version), commit]).status === 0;
  console.info(`Sẽ deploy: ${git("log", "-1", "--format=%h %s", commit)}`);
  console.info(liveIsKnown
    ? `Thay đổi so với web đang chạy:\n${git("log", "--oneline", "--no-merges", `${live.version}..${commit}`) || "  (không có)"}`
    : `Web đang chạy bản "${live.version ?? "không rõ"}", không so sánh được với main.`);

  say("Tạo bản checkout sạch và cài thư viện");
  run("git", ["worktree", "add", "--quiet", "--detach", checkout, commit]);
  run("pnpm", ["install", "--frozen-lockfile", "--prefer-offline", "--reporter=silent"], inCheckout);
  run("node", ["scripts/check-production.mjs"], inCheckout);

  if (options.migrate && !options.check) {
    await confirm("Áp migration mới lên database production kbs-prod?", "migrate");
    say("Áp migration lên kbs-prod");
    run("pnpm", ["exec", "drizzle-kit", "migrate"], inCheckout);
  }
  say("Kiểm tra database production đã đủ migration");
  run("pnpm", ["--silent", "db:check-schema"], inCheckout);

  say("Build (khoảng một phút)");
  run("pnpm", ["--silent", "cf:build"], { ...inCheckout, capture: true });
  const devProject = new URL(devSupabaseUrl).hostname.split(".")[0];
  const fromDev = await filesContaining(path.join(checkout, ".open-next"), devProject);
  if (fromDev.length) throw new Error(`Bản build có nhắc tới database dev: ${fromDev.slice(0, 3).join(", ")}. Dừng.`);

  const mediaConfig = ["--config", `${MEDIA_WORKER}/wrangler.jsonc`, "--env", "production"];
  const mediaChanged = !liveIsKnown || spawnSync("git", ["diff", "--quiet", live.version, commit, "--", MEDIA_WORKER]).status !== 0;
  for (const target of [["--env", "production"], ...(mediaChanged ? [mediaConfig] : [])]) {
    const report = run("pnpm", ["exec", "wrangler", "deploy", "--dry-run", ...target], { ...inCheckout, capture: true });
    if (!fitsFreePlan(report)) throw new Error("Worker vượt 3 MiB của gói Free, hoặc không đọc được dung lượng. Dừng.");
  }
  console.info(`Bản build sạch, vừa gói Free. Worker xử lý ảnh: ${mediaChanged ? "có thay đổi, sẽ deploy" : "không đổi, bỏ qua"}.`);

  const deployments = JSON.parse(run("pnpm", ["exec", "wrangler", "deployments", "list", "--env", "production", "--json"], { ...inCheckout, capture: true }));
  const rollback = `pnpm exec wrangler rollback ${deployments.at(-1).versions[0].version_id} --env production`;

  if (options.check) {
    say("Chạy thử xong, production chưa thay đổi. Deploy thật: pnpm deploy:production");
    return;
  }

  const host = new URL(siteUrl).hostname;
  await confirm(`Deploy ${commit.slice(0, 7)} lên ${host}?`, host);
  say("Deploy");
  if (mediaChanged) run("pnpm", ["exec", "wrangler", "deploy", ...mediaConfig], inCheckout);
  run("pnpm", ["exec", "opennextjs-cloudflare", "deploy", "--env", "production",
    `--var=NEXT_PUBLIC_SITE_URL:${siteUrl}`, `--var=TURNSTILE_EXPECTED_HOSTNAME:${host}`, `--var=GIT_SHA:${commit}`], inCheckout);

  try {
    say("Kiểm tra web thật");
    for (let attempt = 1; ; attempt++) {
      const health = await liveVersion(siteUrl).catch(() => ({}));
      if (health.ok && health.version === commit) break;
      if (attempt === 6) throw new Error(`${host}/api/health chưa báo đúng bản mới.`);
      await new Promise((resolve) => setTimeout(resolve, 10_000));
    }
    run("node", ["scripts/check-public-seo.mjs", siteUrl], inCheckout);
  } finally {
    console.info(`\nQuay lại bản trước nếu cần:\n  ${rollback}`);
  }
  say(`Xong. ${host} đang chạy ${commit.slice(0, 7)}.`);
}

// Ctrl+C stops the running command; the release then fails on it and still cleans up below.
process.on("SIGINT", () => {});

const parent = mkdtempSync(path.join(realpathSync(tmpdir()), "kbs-release-"));
const checkout = path.join(parent, "checkout");
try {
  await release(checkout);
} catch (error) {
  console.error(`\n✘ ${error.message}`);
  process.exitCode = 1;
} finally {
  spawnSync("git", ["worktree", "remove", "--force", checkout], { stdio: "ignore" });
  rmSync(parent, { recursive: true, force: true });
}
