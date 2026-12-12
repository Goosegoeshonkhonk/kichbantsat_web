import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import { getAdminNotifications, getNotificationChannelStatus } from "@/modules/notifications";
import styles from "@/ui/ops.module.css";
import { saveAutomationTemplate, toggleAutomation } from "./actions";

export const metadata: Metadata = { title: "Tự động hoá", robots: { index: false } };

async function AutomationManager() {
  await requireRole("admin.enter");
  const data = await getAdminNotifications();
  const providers = getNotificationChannelStatus();
  return <main className={styles.main}>
    <p className={styles.kicker}>QUẢN TRỊ · THÔNG BÁO</p><h1>Tự động hoá</h1>
    <p className={styles.copy}>Tin chỉ được gửi khi automation được bật và kênh đã cấu hình. Mọi mẫu mới mặc định tắt.</p>
    <p><Link href="/admin">← Cần xử lý</Link></p>
    <section className={styles.scheduleList} aria-label="Trạng thái kênh">
      {providers.map((provider) => <article className={styles.scheduleItem} key={provider.key}><div><strong>{provider.key === "sms" ? "SMS · eSMS CSKH" : "Telegram nội bộ"}</strong><p>{provider.configured ? "Đã có cấu hình kết nối" : "Chưa cấu hình đầy đủ credentials"}</p></div></article>)}
    </section>
    <section className={styles.staffCreate}>
      <h2>Mẫu thông báo</h2>
      {data.automations.map((item) => <article className={styles.scheduleItem} key={item.key}>
        <div><strong>{item.key}</strong><p>{item.trigger} · kênh ưu tiên: {item.channelPriority.join(" → ") || "chưa chọn"}</p><p>{item.template}</p><small>{item.enabled ? "Đang bật" : "Đang tắt"}</small></div>
        <form action={toggleAutomation}>
          <input type="hidden" name="key" value={item.key} />
          <input type="hidden" name="enabled" value={item.enabled ? "false" : "true"} />
          <button className={item.enabled ? styles.button : `${styles.button} ${styles.primary}`} disabled={!item.enabled && !item.channelPriority.some((key) => providers.some((provider) => provider.key === key && provider.configured))}>{item.enabled ? "Tắt" : "Bật"}</button>
        </form>
        <form action={saveAutomationTemplate} className={styles.staffActions}>
          <input type="hidden" name="key" value={item.key} />
          <label className={styles.resetPassword}>Nội dung mẫu<textarea name="template" defaultValue={item.template} maxLength={1500} required /></label>
          <small>Dữ liệu có thể dùng: {"{{code}} {{name}} {{playerCount}} {{startAt}} {{location}} {{city}} {{scenario}} {{status}}"}</small>
          <button className={styles.button}>Lưu nội dung</button>
        </form>
      </article>)}
    </section>
    <section className={styles.staffCreate}>
      <h2>Gửi gần đây</h2>
      {data.logs.length ? data.logs.map((log, index) => <article className={styles.scheduleItem} key={`${log.automationKey}-${log.channel}-${log.targetId}-${index}`}>
        <div><strong>{log.automationKey} · {log.channel} · {log.status}</strong><p>{log.targetType} {log.targetId} · {log.attempts} lần thử · {new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(log.createdAt)}</p>{log.providerStatus && <small>Trạng thái eSMS: {log.providerStatus}</small>}{log.lastError && <small>{log.lastError}</small>}</div>
      </article>) : <p className={styles.copy}>Chưa có lịch sử gửi.</p>}
    </section>
  </main>;
}

export default function NotificationsPage() {
  return <Suspense fallback={<main className={styles.main}>Đang tải cài đặt thông báo…</main>}><AutomationManager /></Suspense>;
}
