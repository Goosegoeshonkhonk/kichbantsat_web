import { describe, expect, it } from "vitest";
import { assertSeedAllowed } from "@/db/seed/seed";

describe("assertSeedAllowed", () => {
  it("allows the dev database", () => {
    expect(() => assertSeedAllowed({ APP_ENV: "development" }, [])).not.toThrow();
  });

  it.each([[{}], [{ APP_ENV: "production" }], [{ APP_ENV: "staging" }]])("refuses anything else (%j)", (env) => {
    expect(() => assertSeedAllowed(env, [])).toThrow(/--allow-prod/);
  });

  it("allows an explicit override", () => {
    expect(() => assertSeedAllowed({ APP_ENV: "production" }, ["--allow-prod"])).not.toThrow();
  });
});
