import { PortalNav } from "./PortalNav";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import styles from "@/ui/ops.module.css";
import { logout } from "../(auth)/nhan-vien/dang-nhap/actions";

const ROLE_LABEL = { admin: "Admin", page_duty: "Trực page", gm: "Người dẫn" } as const;

// The session is request-time data: with Cache Components the gate runs inside <Suspense>.
async function StaffGate({ children }: { children: React.ReactNode }) {
  const principal = await requireRole("portal.enter");
  const roles = [...new Set(principal.roles.map((r) => ROLE_LABEL[r.role]))].join(", ");
  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <span className={styles.brand}><b>✕</b> Kịch Bản Sát · Nội bộ</span>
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
      <PortalNav admin={principal.roles.some(r=>r.role==="admin")}/>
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
