import { ESLint } from "eslint";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Each fixture file under tests/fixtures/boundaries sits at a real layer path (app/, modules/<m>/...,
// lib/, ...) and imports with relative paths, so the lint result depends only on eslint.config.mjs.
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const fixtureRoot = path.join(repoRoot, "tests/fixtures/boundaries");
const ROOT_ENV = "ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH";

const eslint = new ESLint({
  cwd: repoRoot,
  overrideConfigFile: path.join(repoRoot, "eslint.config.mjs"),
  ignore: false,
});

async function boundaryErrors(relativePath: string) {
  const [result] = await eslint.lintFiles([path.join(fixtureRoot, relativePath)]);
  // A parse error would hide every rule, so it must fail the test rather than look "clean".
  expect(result.fatalErrorCount, `${relativePath} failed to parse`).toBe(0);
  return result.messages.filter((m) => m.ruleId === "boundaries/dependencies");
}

const ALLOWED: [string, string][] = [
  ["app/page-index.ts", "app imports a module's index"],
  ["app/route.ts", "app route handler uses next/server"],
  ["app/page-ui.ts", "app imports ui"],
  ["modules/identity/service/session.ts", "a module uses its own repo and domain, lib and db"],
  ["modules/booking/service/cross-index.ts", "a module imports another module's index"],
  ["modules/a/domain/sibling.ts", "domain imports a sibling in the same domain"],
  ["ui/card.tsx", "ui uses next/image and next/link"],
  ["lib/supabase.ts", "lib uses next/headers"],
  ["lib/auth.ts", "lib uses a module index and next/navigation"],
  ["db/client.ts", "db uses a driver package"],
];

const FORBIDDEN: [string, string][] = [
  ["app/page-db.ts", "app imports db directly"],
  ["app/page-internal.ts", "app reaches into a module's internals"],
  ["app/page-headers.ts", "app reads next/headers instead of going through lib"],
  ["modules/booking/service/cross-internal.ts", "a module reaches into another module's repo"],
  ["modules/booking/service/cross-domain.ts", "a module reaches into another module's domain"],
  ["modules/content/service/cache.ts", "a module uses next/cache"],
  ["modules/a/domain/next.ts", "domain uses next/headers"],
  ["modules/a/domain/external.ts", "domain imports an npm package"],
  ["modules/a/domain/core.ts", "domain imports a Node built-in"],
  ["modules/x/lib/nested.ts", "a folder named lib inside a module is still the module"],
  ["ui/bad.tsx", "ui reads next/headers"],
  ["integrations/meta/send.ts", "an integration imports db"],
];

describe("module boundaries (spec 4.2)", () => {
  let previousRoot: string | undefined;

  beforeAll(() => {
    previousRoot = process.env[ROOT_ENV];
    process.env[ROOT_ENV] = fixtureRoot;
  });

  afterAll(() => {
    if (previousRoot === undefined) delete process.env[ROOT_ENV];
    else process.env[ROOT_ENV] = previousRoot;
  });

  it.each(ALLOWED)("allows %s: %s", async (file) => {
    expect(await boundaryErrors(file)).toEqual([]);
  });

  it.each(FORBIDDEN)("forbids %s: %s", async (file) => {
    expect((await boundaryErrors(file)).length).toBeGreaterThan(0);
  });
});
