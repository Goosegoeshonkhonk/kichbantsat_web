import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { getPublicBookingRecap } from "@/modules/booking";
import styles from "@/ui/publication.module.css";
import bookingStyles from "@/ui/booking.module.css";

export const metadata: Metadata = { title: "Yêu cầu giữ chỗ", robots: { index: false, follow: false } };
type Props = PageProps<"/dat-cho/[code]">;

export default async function BookingRecapPage({ params, searchParams }: Props) {
  await io();
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const token = query.t;
  if (!token || Array.isArray(token)) notFound();
  const booking = await getPublicBookingRecap(code, token);
  if (!booking) notFound();
  const start = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(booking.startAt);
  return <main className={styles.page}>
    <p className={styles.eyebrow}>MÃ YÊU CẦU · {booking.code}</p><h1>Tiệm đã nhận yêu cầu</h1>
    <p className={styles.intro}>Lịch đang chờ tiệm liên hệ xác nhận. Mã này chỉ dùng để xem tóm tắt yêu cầu; không thay cho xác nhận lịch.</p>
    <dl className={bookingStyles.recap}>
      <div><dt>Người đặt</dt><dd>{booking.name}</dd></div><div><dt>Hồ sơ</dt><dd>{booking.scenarioName}</dd></div><div><dt>Cơ sở</dt><dd>{booking.locationName} · {booking.city}</dd></div><div><dt>Thời gian</dt><dd>{start}</dd></div><div><dt>Số người</dt><dd>{booking.playerCount}</dd></div>
      {booking.npcRequested && <div><dt>Yêu cầu thêm</dt><dd>NPC · tiệm xác nhận chi phí</dd></div>}{booking.costumeRequested && <div><dt>Yêu cầu thêm</dt><dd>Trang phục cổ trang · tiệm xác nhận khả năng và chi phí</dd></div>}
      <div><dt>Trạng thái</dt><dd>{booking.status === "cancelled" ? "Đã huỷ" : booking.status === "confirmed" ? "Lịch đã xác nhận" : "Chờ tiệm liên hệ"}</dd></div>
    </dl>
  </main>;
}
