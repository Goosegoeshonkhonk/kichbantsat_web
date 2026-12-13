"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/ui/ops.module.css";
import { activeNavHref, type PortalNavItem } from "./portal-nav";

// A client component only to read the path: the layout stays mounted across portal pages,
// so the server cannot know which entry to mark.
export function PortalNav({ items, pendingCount }: { items: PortalNavItem[]; pendingCount: number | null }) {
  const active = activeNavHref(usePathname(), items);
  return (
    <nav className={styles.portalNav} aria-label="Điều hướng nội bộ">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={styles.portalNavLink} aria-current={item.href === active ? "page" : undefined}>
          {item.label}
          {item.showsPendingCount && pendingCount ? (
            <span className={styles.portalNavCount}>
              <span aria-hidden="true">{pendingCount}</span>
              <span className={styles.srOnly}>, {pendingCount} yêu cầu chờ liên hệ</span>
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
