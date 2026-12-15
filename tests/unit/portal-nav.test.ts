import { describe, expect, it } from "vitest";
import { activeNavHref, portalNavItems } from "@/app/(portal)/(staff)/portal-nav";

const labels = (roles: Parameters<typeof portalNavItems>[0]) => portalNavItems(roles).map((item) => item.label);
const ADMIN_LABELS = ["Cần xử lý", "Xếp ca", "Lịch mở bán", "Nội dung web", "Bộ sưu tập & DM", "Chiến dịch", "Tự động", "Nhân sự", "Xuất dữ liệu"];
const SHIFT_LABELS = ["Ca của tôi", "Đăng ký ca"];

describe("portal navigation items", () => {
  it("gives an admin every admin page, in the prototype's order, and no empty 'Ca của tôi'", () => {
    expect(labels(["admin"])).toEqual(ADMIN_LABELS);
  });

  it("adds 'Ca của tôi' after the admin pages when the admin also leads games", () => {
    expect(labels(["admin", "gm"])).toEqual([...ADMIN_LABELS, ...SHIFT_LABELS]);
  });

  it("never shows admin pages to a guide or to page duty", () => {
    expect(labels(["gm"])).toEqual(SHIFT_LABELS);
    expect(labels(["page_duty"])).toEqual(SHIFT_LABELS);
  });

  it("puts the waiting-request count on 'Cần xử lý' only", () => {
    const counted = portalNavItems(["admin", "gm"]).filter((item) => item.showsPendingCount);
    expect(counted.map((item) => item.href)).toEqual(["/admin"]);
  });
});

describe("active portal item", () => {
  const items = portalNavItems(["admin", "gm"]);

  it.each([
    ["/admin", "/admin"],
    ["/admin/lich-mo-ban", "/admin/lich-mo-ban"],
    ["/admin/ca/5b0c2c1e-0000-4000-8000-000000000000", "/admin/lich-mo-ban"],
    ["/admin/noi-dung", "/admin/noi-dung"],
    ["/admin/noi-dung/scenario/5b0c2c1e-0000-4000-8000-000000000000", "/admin/noi-dung"],
    ["/admin/tu-dong-hoa", "/admin/tu-dong-hoa"],
    ["/admin/nhan-vien", "/admin/nhan-vien"],
    ["/admin/xuat-du-lieu", "/admin/xuat-du-lieu"],
    ["/nhan-vien", "/nhan-vien"],
    ["/admin/xep-ca", "/admin/xep-ca"],
    ["/admin/cong-dong", "/admin/cong-dong"],
    ["/admin/chien-dich", "/admin/chien-dich"],
    ["/nhan-vien/dang-ky-ca", "/nhan-vien/dang-ky-ca"],
  ])("marks %s as %s", (pathname, href) => {
    expect(activeNavHref(pathname, items)).toBe(href);
  });

  it("does not light 'Cần xử lý' for every admin page, only for /admin itself", () => {
    expect(activeNavHref("/admin/trang-chua-co", items)).toBeNull();
  });

  it("matches whole path segments, not prefixes of a word", () => {
    expect(activeNavHref("/admin/noi-dung-cu", items)).toBeNull();
    expect(activeNavHref("/nhan-vien-cu", items)).toBeNull();
  });

  it("ignores a trailing slash", () => {
    expect(activeNavHref("/admin/noi-dung/", items)).toBe("/admin/noi-dung");
  });
});
