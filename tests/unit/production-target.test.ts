import { spawnSync } from "node:child_process";
import { expect, test } from "vitest";

const ref = "abcdefghijklmnopqrst";
const url = "https://" + ref + ".supabase.co";
const pool = "postgres://postgres." + ref + ":fake-password@aws-0-ap-southeast-1.pooler.supabase.com:";
const env = {
  SITE_URL: "https://kichbansat.vn",
  PROD_PROJECT_REF: ref,
  DEV_SUPABASE_URL: "https://dev.supabase.co",
  NEXT_PUBLIC_SUPABASE_URL: url,
  DATABASE_URL: pool + "6543/postgres",
  MIGRATION_DATABASE_URL: pool + "5432/postgres",
};
function check(overrides: Record<string,string>) {
  return spawnSync(process.execPath, ["scripts/check-production.mjs"], {
    env: { NODE_ENV: "test", APP_ENV: process.env.APP_ENV, ...env, ...overrides }, encoding: "utf8",
  });
}
test("allows the dedicated production poolers", () => {
  expect(check({}).status).toBe(0);
});
test.each([
  ["SITE_URL", "https://preview.workers.dev"],
  ["DEV_SUPABASE_URL", url + "/"],
  ["NEXT_PUBLIC_SUPABASE_URL", env.DEV_SUPABASE_URL],
  ["DATABASE_URL", env.DATABASE_URL.replace(ref, "dev")],
  ["MIGRATION_DATABASE_URL", env.DATABASE_URL],
  ["MIGRATION_DATABASE_URL", "fake-password"],
])("rejects unsafe %s without leaking credentials", (key, value) => {
  const result = check({ [key]: value });
  expect(result.status).toBe(1);
  expect(result.stderr).not.toContain("fake-password");
});
