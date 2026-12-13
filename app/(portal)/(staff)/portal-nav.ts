import type { Role } from "@/modules/identity";

/** One entry of the portal navigation bar (prototype/demo-v2.html #adminnav, #staffnav). */
export type PortalNavItem = {
  href: string;
  label: string;
  /** Other path prefixes that belong to this entry, e.g. one session's page under "Lịch mở bán". */
  sections?: string[];
  /** Matches only this exact path: "/admin" must not light up for every admin page. */
  exact?: boolean;
  /** Shows how many booking requests wait for the shop to call. */
  showsPendingCount?: boolean;
};

// Only pages that exist today: the prototype's Hộp thư, Lịch DM, Nhóm ghép, Đánh giá and Lương come later.
const ADMIN_ITEMS: PortalNavItem[] = [
  { href: "/admin", label: "Cần xử lý", exact: true, showsPendingCount: true },
  { href: "/admin/lich-mo-ban", label: "Lịch mở bán", sections: ["/admin/ca"] },
  { href: "/admin/noi-dung", label: "Nội dung web" },
  { href: "/admin/tu-dong-hoa", label: "Tự động" },
  { href: "/admin/nhan-vien", label: "Nhân sự" },
  { href: "/admin/xuat-du-lieu", label: "Xuất dữ liệu" },
];

const MY_SHIFTS: PortalNavItem = { href: "/nhan-vien", label: "Ca của tôi" };

export function portalNavItems(roles: readonly Role[]): PortalNavItem[] {
  const isAdmin = roles.includes("admin");
  const items = isAdmin ? [...ADMIN_ITEMS] : [];
  // An admin who never leads a game would only ever see an empty list there.
  if (!isAdmin || roles.includes("gm")) items.push(MY_SHIFTS);
  return items;
}

function isWithin(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** The href of the entry the current page belongs to, or null when none does. */
export function activeNavHref(pathname: string, items: readonly PortalNavItem[]): string | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const match = items.find((item) =>
    item.exact ? path === item.href : [item.href, ...(item.sections ?? [])].some((prefix) => isWithin(path, prefix)),
  );
  return match?.href ?? null;
}
