import { describe, expect, it } from "vitest";
import { deniedRedirect, isProtectedPath, loginRedirect, safeNextPath } from "@/modules/identity/domain/routes";

describe("isProtectedPath", () => {
  it.each([
    ["/admin", "admin"],
    ["/admin/xuat-ca", "admin"],
    ["/nhan-vien", "portal"],
    ["/nhan-vien/ca-cua-toi", "portal"],
    ["/nhan-vien/dang-nhap", null],
    ["/", null],
    ["/kich-ban/nien-luan", null],
    ["/administrator", null],
    ["/nhan-vien-moi", null],
  ])("%s → %s", (path, area) => {
    expect(isProtectedPath(path)).toBe(area);
  });
});

describe("redirects", () => {
  it("sends a signed-out visitor to login and remembers where they were going", () => {
    expect(loginRedirect("/admin")).toBe("/nhan-vien/dang-nhap?next=%2Fadmin");
  });

  it("sends a staff member without admin rights back to the portal", () => {
    expect(deniedRedirect("admin.enter")).toBe("/nhan-vien?loi=khong-co-quyen");
  });

  it("sends someone with no portal rights to login, not to /nhan-vien (which would loop)", () => {
    expect(deniedRedirect("portal.enter")).toBe("/nhan-vien/dang-nhap?loi=khong-co-quyen");
  });
});

describe("safeNextPath", () => {
  it.each([
    ["/admin", "/admin"],
    ["/nhan-vien?tab=1", "/nhan-vien?tab=1"],
    ["//evil.example", "/nhan-vien"],
    ["https://evil.example", "/nhan-vien"],
    ["/\\evil.example", "/nhan-vien"],
    ["/\t/evil.example", "/nhan-vien"],
    ["/\n/evil.example", "/nhan-vien"],
    ["/\t\\evil.example", "/nhan-vien"],
    ["/admin#x", "/admin#x"],
    ["", "/nhan-vien"],
    [null, "/nhan-vien"],
  ])("%j → %s", (next, expected) => {
    expect(safeNextPath(next)).toBe(expected);
  });
});
