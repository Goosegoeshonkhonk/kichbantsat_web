"use client";

import { useActionState } from "react";
import { createStaffAction, resetStaffPasswordAction, toggleStaffAction, type StaffActionState } from "./actions";
import styles from "@/ui/ops.module.css";

type Location = { id: string; city: string; name: string };
type StaffAccount = { id: string; name: string; username: string | null; active: boolean; role: string | null; locationName: string | null };
const roleLabels: Record<string, string> = { admin: "Admin", page_duty: "Trực page", gm: "Người dẫn" };

export function StaffManager({ locations, staff, selectedLocationId }: { locations: Location[]; staff: StaffAccount[]; selectedLocationId: string }) {
  const [state, action, pending] = useActionState<StaffActionState, FormData>(createStaffAction, {});
  return <>
    <section className={styles.staffCreate}>
      <h2>Tạo tài khoản</h2>
      <form action={action} className={styles.fields}>
        <label className={styles.field}>Username<input name="username" minLength={3} maxLength={32} pattern="[a-zA-Z0-9._-]+" autoComplete="off" required /></label>
        <label className={styles.field}>Tên hiển thị<input name="name" minLength={2} maxLength={120} required /></label>
        <label className={styles.field}>Mật khẩu ban đầu<input name="password" type="password" minLength={10} maxLength={128} autoComplete="new-password" required /></label>
        <label className={styles.field}>Vai trò<select name="role" defaultValue="page_duty"><option value="page_duty">Trực page</option><option value="gm">Người dẫn</option><option value="admin">Admin</option></select></label>
        <label className={styles.field}>Cơ sở<select name="locationId" defaultValue={selectedLocationId}><option value="">Không gắn cơ sở (chỉ admin)</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.city} · {location.name}</option>)}</select></label>
        <p className={styles.error} aria-live="polite">{state.error ?? state.message}</p>
        <div className={styles.actions}><button className={`${styles.button} ${styles.primary}`} disabled={pending}>{pending ? "Đang tạo…" : "Tạo username và mật khẩu"}</button></div>
        <p className={styles.copy}>Nhân viên đăng nhập bằng username này. Mật khẩu được lưu trong Supabase Auth; sau khi tạo, chỉ admin còn có thể đặt mật khẩu mới.</p>
      </form>
    </section>
    <section className={styles.scheduleList}>
      <div className={styles.scheduleHeading}><h2>Tài khoản hiện có</h2><form action="/admin/nhan-vien" method="get" className={styles.filterForm}>
        <label className={styles.field}>Lọc theo cơ sở<select name="coSo" defaultValue={selectedLocationId}><option value="">Tất cả cơ sở</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.city} · {location.name}</option>)}</select></label>
        <button className={styles.button}>Lọc</button>
      </form></div>
      {staff.length ? staff.map((account) => <article className={styles.scheduleItem} key={account.id}>
        <div><strong>{account.name} · @{account.username ?? "chưa có username"}</strong><p>{account.role ? roleLabels[account.role] ?? account.role : "Chưa gán vai trò"} · {account.locationName ?? (account.role === "admin" ? "Toàn hệ thống" : "Chưa gán cơ sở")}</p><small>{account.active ? "Đang hoạt động" : "Đã khoá"}</small></div>
        <div className={styles.staffActions}>
          <form action={toggleStaffAction}><input type="hidden" name="staffId" value={account.id} /><input type="hidden" name="active" value={account.active ? "false" : "true"} /><button className={styles.button}>{account.active ? "Khoá tài khoản" : "Mở lại"}</button></form>
          <form action={resetStaffPasswordAction}><input type="hidden" name="staffId" value={account.id} /><label className={styles.resetPassword}>Mật khẩu mới<input name="password" type="password" minLength={10} maxLength={128} autoComplete="new-password" required /></label><button className={styles.button}>Đặt lại</button></form>
        </div>
      </article>) : <p className={styles.copy}>Chưa có tài khoản nhân viên.</p>}
    </section>
  </>;
}
