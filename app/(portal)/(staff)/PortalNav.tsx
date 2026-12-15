"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import s from "@/ui/ops.module.css";
const adminLinks = [
  ["/admin", "Yêu cầu"],
  ["/admin/xep-ca", "Xếp ca"],
  ["/admin/lich-mo-ban", "Lịch mở bán"],
  ["/admin/nhan-vien", "Nhân viên"],
  ["/admin/noi-dung", "Website"],
  ["/admin/cong-dong", "Bộ sưu tập & DM"],
  ["/admin/chien-dich", "Chiến dịch"],
  ["/admin/tu-dong-hoa", "Thông báo"],
  ["/admin/xuat-du-lieu", "Xuất CSV"],
];
export function PortalNav({ admin }: { admin: boolean }) {
  const path = usePathname(),
    managing = admin && path.startsWith("/admin");
  const links = managing
    ? [...adminLinks, ["/nhan-vien", "Ca của tôi ↗"]]
    : [
        ["/nhan-vien", "Ca của tôi"],
        ["/nhan-vien/dang-ky-ca", "Đăng ký ca"],
        ...(admin
          ? [
              ["/admin/xep-ca", "Xếp ca"],
              ["/admin", "Quản trị ↗"],
            ]
          : []),
      ];
  return (
    <nav className={s.navigation} aria-label="Nội bộ">
      {links.map(([to, label]) => (
        <Link
          key={to}
          href={to}
          prefetch={false}
          ref={(el) => {
            if (el?.getAttribute("aria-current")) el.scrollIntoView({ inline: "nearest", block: "nearest" });
          }}
          aria-current={
            path === to || (to !== "/admin" && to !== "/nhan-vien" && path.startsWith(to + "/"))
              ? "page"
              : undefined
          }
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
