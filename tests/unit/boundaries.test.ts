import { ESLint, type Linter } from "eslint";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const fixtureRoot = path.join(repoRoot, "tests/fixtures/boundaries");
const ROOT_ENV = "ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH";
const RELEVANT = new Set(["boundaries/dependencies"]);

async function lintFixture(relativePath: string): Promise<Linter.LintMessage[]> {
  const eslint = new ESLint({
    cwd: repoRoot,
    overrideConfigFile: path.join(repoRoot, "eslint.config.mjs"),
    ignore: false,
  });
  const [result] = await eslint.lintFiles([path.join(fixtureRoot, relativePath)]);
  return result.messages.filter((m) => m.ruleId !== null && RELEVANT.has(m.ruleId));
}

describe("module boundaries", () => {
  let previousRoot: string | undefined;

  beforeAll(() => {
    previousRoot = process.env[ROOT_ENV];
    process.env[ROOT_ENV] = fixtureRoot;
  });

  afterAll(() => {
    if (previousRoot === undefined) delete process.env[ROOT_ENV];
    else process.env[ROOT_ENV] = previousRoot;
  });

  it("forbids app from importing db directly", async () => {
    const messages = await lintFixture("app/x.ts");
    expect(messages.map((m) => m.ruleId)).toContain("boundaries/dependencies");
  });

  it("forbids next/* inside a module's domain", async () => {
    const messages = await lintFixture("modules/a/domain/x.ts");
    expect(messages.map((m) => m.ruleId)).toContain("boundaries/dependencies");
  });

  it("lets app import a module's public index", async () => {
    expect(await lintFixture("app/y.ts")).toEqual([]);
  });

  it("lets lib import next/headers", async () => {
    expect(await lintFixture("lib/x.ts")).toEqual([]);
  });
});
