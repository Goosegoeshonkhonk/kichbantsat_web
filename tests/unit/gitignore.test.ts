import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The repo is public: any file that can hold a secret must never be committable.
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

function isIgnored(path: string): boolean {
  const result = spawnSync("git", ["check-ignore", "--no-index", "-q", path], { cwd: repoRoot });
  if (result.status === 128) throw new Error(result.stderr.toString());
  return result.status === 0;
}

describe(".gitignore", () => {
  it.each([".env", ".env.local", ".env.production", ".env.production.local", ".dev.vars", ".dev.vars.preview", ".dev.vars.production"])(
    "ignores secret file %s",
    (path) => {
      expect(isIgnored(path)).toBe(true);
    },
  );

  it("keeps .env.example committable", () => {
    expect(isIgnored(".env.example")).toBe(false);
  });
});
