// Builds and deploys the demo Worker (wrangler env "preview") to workers.dev on Workers Free.
//
//   pnpm deploy:preview                 build, then deploy
//   pnpm deploy:preview --skip-build    deploy the last build again
//
// Build-time values come from .env.local (the shared kbs-dev project), overridden below for the
// demo. SUPABASE_SERVICE_ROLE_KEY and a fresh CRON_SECRET are uploaded as Worker secrets through a
// temporary 0600 file that is deleted when the script ends. TURNSTILE_SECRET_KEY is set once, by
// hand, so it never sits in a file:
//
//   pnpm exec wrangler secret put TURNSTILE_SECRET_KEY --env preview
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import dotenv from "dotenv";

const local = dotenv.parse(readFileSync(".env.local"));
if (!local.SUPABASE_SERVICE_ROLE_KEY) throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing in .env.local");

// Public, but kept in .env.local rather than the repo: the workers.dev address carries the account's
// subdomain. PREVIEW_TURNSTILE_SITE_KEY belongs to a Turnstile widget made for that hostname.
const SITE_URL = process.env.PREVIEW_SITE_URL ?? local.PREVIEW_SITE_URL ?? "";
const TURNSTILE_SITE_KEY = process.env.PREVIEW_TURNSTILE_SITE_KEY ?? local.PREVIEW_TURNSTILE_SITE_KEY ?? "";
const runtimeVars = SITE_URL
  ? [`--var=NEXT_PUBLIC_SITE_URL:${SITE_URL}`, `--var=TURNSTILE_EXPECTED_HOSTNAME:${new URL(SITE_URL).hostname}`]
  : [];

const env = {
  ...process.env,
  APP_ENV: "preview",
  NEXT_PUBLIC_SITE_URL: SITE_URL,
  // Never ship Cloudflare's always-pass test keys from .env.local to a public address. Without a
  // real site key the booking form fails closed.
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: TURNSTILE_SITE_KEY,
  TURNSTILE_SECRET_KEY: "",
  TURNSTILE_EXPECTED_HOSTNAME: "",
  // OpenNext's deploy reads bindings through Wrangler's local platform proxy, which needs a local
  // stand-in for Hyperdrive. It is only used on this machine and is never uploaded.
  CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE:
    process.env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE ?? local.DATABASE_URL,
};

function run(command, args) {
  const result = spawnSync(command, args, { env, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// `--skip-build` redeploys the last build, e.g. after a failed upload.
if (!process.argv.includes("--skip-build")) run("pnpm", ["cf:build"]);

const secretsDirectory = mkdtempSync(path.join(tmpdir(), "kbs-preview-"));
const secretsFile = path.join(secretsDirectory, "secrets.json");
try {
  writeFileSync(
    secretsFile,
    JSON.stringify({
      SUPABASE_SERVICE_ROLE_KEY: local.SUPABASE_SERVICE_ROLE_KEY,
      CRON_SECRET: randomBytes(32).toString("hex"),
    }),
    { mode: 0o600 },
  );
  run("pnpm", ["exec", "opennextjs-cloudflare", "deploy", "--env", "preview", `--secrets-file=${secretsFile}`, ...runtimeVars]);
} finally {
  rmSync(secretsDirectory, { recursive: true, force: true });
}
