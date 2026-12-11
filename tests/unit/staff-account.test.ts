import { describe, expect, it } from "vitest";
import { staffAccountSchema } from "@/contracts/staff";

describe("admin-created staff accounts", () => {
  it("normalizes usernames and requires a facility for non-admin roles", () => {
    const result = staffAccountSchema.safeParse({ username: "  ANH.NGUYEN ", name: "Anh Nguyen", password: "safe-password-123", role: "gm", locationId: crypto.randomUUID() });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.username).toBe("anh.nguyen");
    expect(staffAccountSchema.safeParse({ username: "nhanvien", name: "Nhân viên", password: "safe-password-123", role: "gm", locationId: "" }).success).toBe(false);
  });

  it("allows an admin account without a facility and rejects weak passwords", () => {
    expect(staffAccountSchema.safeParse({ username: "quantri", name: "Quản trị", password: "safe-password-123", role: "admin", locationId: "" }).success).toBe(true);
    expect(staffAccountSchema.safeParse({ username: "quantri", name: "Quản trị", password: "short", role: "admin", locationId: "" }).success).toBe(false);
  });
});
