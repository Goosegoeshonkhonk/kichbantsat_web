import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import { countBookingsNeedingContact } from "@/modules/booking";
import styles from "@/ui/ops.module.css";
import { logout } from "../(auth)/nhan-vien/dang-nhap/actions";
import { PortalNav } from "./PortalNav";
import { portalNavItems } from "./portal-nav";

const ROLE_LABEL = { admin: "Admin", page_duty: "Trực page", gm: "Người dẫn" } as const;

// A missing badge is better than a portal that will not open: the count is a hint, the list is on Cần xử lý.
async function pendingContactCount() {
  try {
    return await countBookingsNeedingContact();
  } catch (error) {
    console.error("portal nav: could not count bookings waiting for contact", error);
    return null;
  }
}

// The session is request-time data: with Cache Components the gate runs inside <Suspense>.
async function StaffGate({ children }: { children: React.ReactNode }) {
  const principal = await requireRole("portal.enter");
  const roleKeys = principal.roles.map((r) => r.role);
  const isAdmin = roleKeys.includes("admin");
  const roles = [...new Set(roleKeys.map((role) => ROLE_LABEL[role]))].join(", ");
  const pendingCount = isAdmin ? await pendingContactCount() : null;
  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <Link href={isAdmin ? "/admin" : "/nhan-vien"} className={styles.brand}>
          X Kịch Bản Sát <span>· Nội bộ</span>
        </Link>
        <PortalNav items={portalNavItems(roleKeys)} pendingCount={pendingCount} />
        <div className={styles.session}>
          <span data-testid="session-badge">
            {principal.name} · {roles}
          </span>
          <form action={logout}>
            <button type="submit" className={styles.button}>
              Đăng xuất
            </button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className={styles.main}>Đang kiểm tra đăng nhập…</p>}>
      <StaffGate>{children}</StaffGate>
    </Suspense>
  );
}
