import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { ciPassed, filesContaining, fitsFreePlan, productionEnv } from "@/scripts/production-release.mjs";

const ref = "abcdefghijklmnopqrst";
const production = {
  PROD_PROJECT_REF: ref,
  POOLER_HOST: "aws-0-ap-southeast-1.pooler.supabase.com",
  DATABASE_PASSWORD: "p@ss/word",
  SITE_URL: "https://kichbansat.vn",
  NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "publishable",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAA",
  SUPABASE_SERVICE_ROLE_KEY: "service-role",
};
const machine = { PATH: process.env.PATH, HOME: "/home/nova", DATABASE_URL: "postgres://dev", E2E_ADMIN_PASSWORD: "dev-admin" };
const release = (changes = {}): Record<string, string> => productionEnv({ ...production, ...changes }, "https://devdevdevdevdevdevde.supabase.co", machine);

describe("the settings a production build runs with", () => {
  test("pass the production target check", () => {
    const result = spawnSync(process.execPath, ["scripts/check-production.mjs"], { env: { NODE_ENV: "test", APP_ENV: "production", ...release() }, encoding: "utf8" });
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  test("take nothing from this machine's dev settings", () => {
    const env = release();
    expect(env.HOME).toBe("/home/nova");
    expect(env.DATABASE_URL).not.toContain("dev");
    expect(env).not.toHaveProperty("E2E_ADMIN_PASSWORD");
  });

  test("leave out the secrets the Worker already holds", () => {
    expect(Object.values(release())).not.toContain("service-role");
  });

  test("name what is missing without showing any value", () => {
    expect(() => release({ POOLER_HOST: "", SITE_URL: undefined })).toThrow(/POOLER_HOST, SITE_URL$/);
  });

  test("refuse Cloudflare's always-pass Turnstile key", () => {
    expect(() => release({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA" })).toThrow("Turnstile");
  });
});

test("only a finished, green CI run of the push to this exact commit counts", () => {
  const run = { headSha: "abc", event: "push", status: "completed", conclusion: "success" };
  expect(ciPassed([run], "abc")).toBe(true);
  expect(ciPassed([], "abc")).toBe(false);
  expect(ciPassed([{ ...run, headSha: "older" }], "abc")).toBe(false);
  expect(ciPassed([{ ...run, status: "in_progress", conclusion: "" }], "abc")).toBe(false);
  expect(ciPassed([{ ...run, conclusion: "failure" }], "abc")).toBe(false);
  expect(ciPassed([{ ...run, event: "pull_request" }], "abc")).toBe(false);
});

test("a Worker over the free plan's 3 MiB, or a report without a size, stops the release", () => {
  expect(fitsFreePlan("Total Upload: 12510.00 KiB / gzip: 2561.56 KiB")).toBe(true);
  expect(fitsFreePlan("Total Upload: 14000.00 KiB / gzip: 3072.00 KiB")).toBe(false);
  expect(fitsFreePlan("✘ [ERROR] Build failed")).toBe(false);
});

test("finds the built files that mention the dev project", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "kbs-release-"));
  try {
    await mkdir(path.join(directory, "server"));
    await writeFile(path.join(directory, "server/handler.mjs"), `fetch("https://devproject.supabase.co")`);
    await writeFile(path.join(directory, "clean.js"), "ok");
    expect(await filesContaining(directory, "devproject")).toEqual([path.join("server", "handler.mjs")]);
    expect(await filesContaining(directory, "nowhere")).toEqual([]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
