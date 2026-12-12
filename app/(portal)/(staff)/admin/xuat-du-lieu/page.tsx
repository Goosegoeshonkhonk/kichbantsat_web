import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { listStaffLocations } from "@/modules/identity";
import { listRecentSheetsSyncLogs, parseSheetsSyncConfig } from "@/modules/exports";
import styles from "@/ui/ops.module.css";

export const metadata: Metadata = { title: "Xuất dữ liệu", robots: { index: false } };

function todayInVietnam() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export default async function AdminExportsPage() {
  await requireRole("admin.enter");
  const [locations, syncLogs] = await Promise.all([listStaffLocations(), listRecentSheetsSyncLogs().catch((error) => {
    console.error("Sheets sync log is unavailable", { name: error instanceof Error ? error.name : "UnknownError" });
    return null;
  })]);
  const sheetsEnabled = Boolean(parseSheetsSyncConfig({
    enabled: process.env.SHEETS_SYNC_ENABLED,
    url: process.env.SHEETS_WEBHOOK_URL,
    secret: process.env.SHEETS_WEBHOOK_SECRET,
  }));
  const today = todayInVietnam();
  return <main className={styles.main}>
    <p className={styles.kicker}>QUẢN TRỊ · DỮ LIỆU</p>
    <h1>Xuất dữ liệu</h1>
    <p className={styles.copy}>Tệp CSV có thông tin khách, chỉ admin tải được. Mỗi lần xuất được ghi vào nhật ký.</p>
    <p><Link href="/admin">← Cần xử lý</Link></p>
    <section className={styles.staffCreate}>
      <h2>Đồng bộ Google Sheets</h2>
      <p className={styles.copy}>Trạng thái: <strong>{sheetsEnabled ? "Đang bật" : "Đang tắt"}</strong>. Dữ liệu cá nhân chỉ được gửi tới Sheet đã được quán chọn và phê duyệt.</p>
      {syncLogs === null ? <p className={styles.warning}>Nhật ký chưa sẵn sàng. Cần áp dụng migration M7 trước khi bật đồng bộ.</p> : syncLogs.length === 0 ? <p className={styles.copy}>Chưa có lần đồng bộ nào.</p> : <ul className={styles.syncLogList}>
        {syncLogs.map((log) => <li className={styles.syncLogItem} key={log.eventId}>
          <div><strong>{log.entity === "bookings" ? "Đặt chỗ" : "Ca"}</strong> · {log.direction === "inbound" ? "Từ Sheet vào web" : "Từ web ra Sheet"}</div>
          <div>{log.status === "delivered" ? "Đã đồng bộ" : log.status === "applied" ? "Đã cập nhật" : "Lỗi"} · {log.attempts} lần thử · {new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }).format(log.updatedAt)}</div>
          {log.lastError && <p className={styles.error}>{log.lastError}</p>}
        </li>)}
      </ul>}
    </section>
    {[{ entity: "bookings", title: "Đặt chỗ", description: "Mọi yêu cầu đặt chỗ trong khoảng ngày, gồm cả đã huỷ." }, { entity: "sessions", title: "Ca đã xuất", description: "Thông tin ca, người dẫn, khách và tiền cọc đã ghi nhận." }].map((item) => <section className={styles.staffCreate} key={item.entity}>
      <h2>{item.title}</h2><p className={styles.copy}>{item.description}</p>
      <form action="/api/admin/exports" method="get" className={styles.exportForm}>
        <input type="hidden" name="entity" value={item.entity} />
        <label className={styles.field}>Từ ngày<input type="date" name="from" required defaultValue={today} /></label>
        <label className={styles.field}>Đến ngày<input type="date" name="to" required defaultValue={today} /></label>
        <label className={styles.field}>Cơ sở<select name="coSo" defaultValue=""><option value="">Tất cả cơ sở</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.city} · {location.name}</option>)}</select></label>
        <button className={`${styles.button} ${styles.primary}`}>Tải CSV</button>
      </form>
    </section>)}
    <p className={styles.copy}>Hiện chưa có bảng lương, review hoặc nhóm ghép trong schema ứng dụng nên chưa thể xuất các mục đó.</p>
  </main>;
}
