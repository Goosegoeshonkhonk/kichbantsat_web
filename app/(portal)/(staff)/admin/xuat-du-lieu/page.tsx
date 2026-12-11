import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import styles from "@/ui/ops.module.css";

export const metadata: Metadata = { title: "Xuất dữ liệu", robots: { index: false } };

function todayInVietnam() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export default async function AdminExportsPage() {
  await requireRole("admin.enter");
  const today = todayInVietnam();
  return <main className={styles.main}>
    <p className={styles.kicker}>QUẢN TRỊ · DỮ LIỆU</p>
    <h1>Xuất dữ liệu</h1>
    <p className={styles.copy}>Tệp CSV có thông tin khách, chỉ admin tải được. Mỗi lần xuất được ghi vào nhật ký.</p>
    <p><Link href="/admin">← Cần xử lý</Link></p>
    {[{ entity: "bookings", title: "Đặt chỗ", description: "Mọi yêu cầu đặt chỗ trong khoảng ngày, gồm cả đã huỷ." }, { entity: "sessions", title: "Ca đã xuất", description: "Thông tin ca, người dẫn, khách và tiền cọc đã ghi nhận." }].map((item) => <section className={styles.staffCreate} key={item.entity}>
      <h2>{item.title}</h2><p className={styles.copy}>{item.description}</p>
      <form action="/api/admin/exports" method="get" className={styles.exportForm}>
        <input type="hidden" name="entity" value={item.entity} />
        <label className={styles.field}>Từ ngày<input type="date" name="from" required defaultValue={today} /></label>
        <label className={styles.field}>Đến ngày<input type="date" name="to" required defaultValue={today} /></label>
        <button className={`${styles.button} ${styles.primary}`}>Tải CSV</button>
      </form>
    </section>)}
    <p className={styles.copy}>Hiện chưa có bảng lương, review hoặc nhóm ghép trong schema ứng dụng nên chưa thể xuất các mục đó.</p>
  </main>;
}
