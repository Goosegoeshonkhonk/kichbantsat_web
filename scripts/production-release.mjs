import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

// The decisions behind `pnpm deploy:production`, kept apart from the commands it runs so they can be tested.

const REQUIRED = [
  "PROD_PROJECT_REF", "POOLER_HOST", "DATABASE_PASSWORD", "SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
];
// What commands need from the machine. Everything else, dev credentials included, stays behind.
const FROM_MACHINE = ["PATH", "HOME", "USER", "TMPDIR", "SHELL", "PNPM_HOME", "XDG_CONFIG_HOME", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"];

/**
 * The same settings .github/workflows/deploy.yml passes. The Worker's own secrets are not among
 * them: they were set with `wrangler secret put` and survive a deploy.
 */
export function productionEnv(settings, devSupabaseUrl, machine) {
  const missing = REQUIRED.filter((name) => !settings[name]);
  if (missing.length) throw new Error(`Thiếu cấu hình production: ${missing.join(", ")}`);
  if (/^[123]x0000/.test(settings.NEXT_PUBLIC_TURNSTILE_SITE_KEY)) {
    throw new Error("NEXT_PUBLIC_TURNSTILE_SITE_KEY là khoá thử Turnstile của Cloudflare, không dùng cho web thật.");
  }
  const database = (port) =>
    `postgresql://postgres.${settings.PROD_PROJECT_REF}:${encodeURIComponent(settings.DATABASE_PASSWORD)}@${settings.POOLER_HOST}:${port}/postgres`;
  return {
    ...Object.fromEntries(FROM_MACHINE.filter((name) => machine[name]).map((name) => [name, machine[name]])),
    CI: "1",
    APP_ENV: "production",
    SITE_URL: settings.SITE_URL,
    PROD_PROJECT_REF: settings.PROD_PROJECT_REF,
    DEV_SUPABASE_URL: devSupabaseUrl,
    NEXT_PUBLIC_SITE_URL: settings.SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: settings.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: settings.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: settings.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    DATABASE_URL: database(6543),
    MIGRATION_DATABASE_URL: database(5432),
    // OpenNext reads bindings through Wrangler's local proxy, which wants a stand-in for Hyperdrive. Never uploaded.
    CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: database(6543),
  };
}

export function ciPassed(runs, commit) {
  return runs.some((run) => run.headSha === commit && run.event === "push" && run.status === "completed" && run.conclusion === "success");
}

/** Reads the size from `wrangler deploy --dry-run`; Workers Free takes 3 MiB compressed. */
export function fitsFreePlan(report) {
  const size = /Total Upload:.*gzip:\s*([\d.]+) KiB/.exec(report)?.[1];
  return size !== undefined && Number(size) < 3072;
}

export async function filesContaining(directory, text) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  const found = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    if ((await readFile(file)).includes(text)) found.push(path.relative(directory, file));
  }
  return found;
}
