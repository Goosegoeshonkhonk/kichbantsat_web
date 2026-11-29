import { describe, expect, it } from "vitest";
import { loginSchema } from "@/contracts/auth";
import { normalizeVnPhone } from "@/contracts/phone";

describe("loginSchema", () => {
  it("trims and lowercases the email (Review Focus 1)", () => {
    expect(loginSchema.parse({ email: " Admin@KBS.vn ", password: "12345678" }).email).toBe("admin@kbs.vn");
  });

  it("rejects a short password and a malformed email", () => {
    expect(loginSchema.safeParse({ email: "admin@kbs.vn", password: "1234567" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "admin", password: "12345678" }).success).toBe(false);
  });
});

describe("normalizeVnPhone (AC-01)", () => {
  it.each([
    ["+84 912 345 678", "0912345678"],
    ["0912.345.678", "0912345678"],
    ["0912-345-678", "0912345678"],
    ["84912345678", "0912345678"],
    [" 0912345678 ", "0912345678"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeVnPhone(input)).toBe(expected);
  });

  it.each(["123", "09123456789", "1912345678", "+1 912 345 678", "09123abc78", ""])("rejects %j", (input) => {
    expect(normalizeVnPhone(input)).toBeNull();
  });
});
