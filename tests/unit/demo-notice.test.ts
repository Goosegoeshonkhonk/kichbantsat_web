import { describe, expect, it } from "vitest";
import { isDemoEnvironment } from "@/lib/demo";

describe("demo notice", () => {
  it("shows on every environment except production, including when APP_ENV is missing", () => {
    expect(isDemoEnvironment("development")).toBe(true);
    expect(isDemoEnvironment("preview")).toBe(true);
    expect(isDemoEnvironment("local")).toBe(true);
    expect(isDemoEnvironment(undefined)).toBe(true);
    expect(isDemoEnvironment("production")).toBe(false);
  });
});
