import { isBookingPreview } from "@/lib/preview";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cancelDemoBooking, reviewAccess, submitReview, getPublicBookingRecap } from "@/modules/booking";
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
  async function cancel() {
    "use server";
    if (!isBookingPreview() || typeof token !== "string") notFound();
    await cancelDemoBooking(code, token);
    redirect("/dat-cho/" + encodeURIComponent(code) + "?t=" + encodeURIComponent(token));
  }
  const access = await reviewAccess(code, token);
  async function send(data: FormData) {
    "use server";
    if (typeof token !== "string") notFound();
    const saved = await submitReview(code, token, {
      stars: data.get("stars"),
      body: data.get("body"),
      dmStars: data.get("dmStars") || undefined,
      dmBody: data.get("dmBody") || undefined,
      consent: data.get("consent"),
    });
    redirect("/dat-cho/" + encodeURIComponent(code) + "?t=" + encodeURIComponent(token) + (saved ? "" : "&error=1"));
  }
  const start = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(booking.startAt);
  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>MÃ YÊU CẦU · {booking.code}</p>
      <h1>{booking.trial ? (booking.status === "cancelled" ? "Đã hủy phiếu thử" : "Phiếu đặt thử") : "Tiệm đã nhận yêu cầu"}</h1>
      {booking.trial && <p><Link href="/dat-lich">Đặt thử lần nữa →</Link></p>}
      {!booking.trial && booking.status === "awaiting_contact" && <p className={styles.intro}>Tiệm sẽ liên hệ để xác nhận lịch.</p>}
      {booking.isMatch && <p>Ghép kèo</p>}
      {booking.dm && <p>DM đã chọn · {booking.dm}</p>}
      <dl className={bookingStyles.recap}>
        <div>
          <dt>Người đặt</dt>
          <dd>{booking.name}</dd>
        </div>
        <div>
          <dt>Hồ sơ</dt>
          <dd>{booking.scenarioName}</dd>
        </div>
        <div>
          <dt>Cơ sở</dt>
          <dd>
            {booking.locationName} · {booking.city}
          </dd>
        </div>
        <div>
          <dt>Thời gian</dt>
          <dd>{start}</dd>
        </div>
        <div>
          <dt>Số người</dt>
          <dd>{booking.playerCount}</dd>
        </div>
        {booking.npcRequested && (
          <div>
            <dt>Yêu cầu thêm</dt>
            <dd>NPC · tiệm xác nhận chi phí</dd>
          </div>
        )}
        {booking.costumeRequested && (
          <div>
            <dt>Yêu cầu thêm</dt>
            <dd>Trang phục cổ trang · tiệm xác nhận khả năng và chi phí</dd>
          </div>
        )}
        <div>
          <dt>Trạng thái</dt>
          <dd>
            {booking.status === "cancelled"
              ? "Đã huỷ"
              : booking.status === "confirmed"
                ? "Lịch đã xác nhận"
                : "Chờ tiệm liên hệ"}
          </dd>
        </div>
      </dl>
      {booking.trial && booking.status === "awaiting_contact" && isBookingPreview() && (
        <form action={cancel}><button className="redLink">Hủy đặt thử</button></form>
      )}
      {access?.submitted ? (
        <p>Cảm ơn bạn đã gửi đánh giá. Tiệm sẽ kiểm duyệt trước khi đăng.</p>
      ) : (
        access && (
          <form action={send} className="reviewForm">
            <h2>Đánh giá {booking.scenarioName}</h2>
            <label>
              Điểm kịch bản
              <select name="stars" required defaultValue="">
                <option value="">Chọn điểm</option>
                {[5, 4, 3, 2, 1].map((v) => (
                  <option key={v} value={v}>
                    {v}/5
                  </option>
                ))}
              </select>
            </label>
            <label>
              Trải nghiệm của bạn
              <textarea required name="body" minLength={3} maxLength={700} />
            </label>
            {access.alias && (
              <>
                <label>
                  Đánh giá {access.alias}
                  <select name="dmStars">
                    <option value="">Bỏ qua</option>
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>
                        {v}/5
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Nhận xét về DM nếu đã chấm điểm
                  <textarea name="dmBody" minLength={3} maxLength={700} />
                </label>
              </>
            )}
            <label>
              <input type="checkbox" name="consent" required /> Đồng ý đăng ẩn danh. Không tiết lộ đáp án hoặc thông tin
              liên hệ.
            </label>
            {query.error && <p role="alert">Kiểm tra điểm và lời nhận xét cho mỗi mục bạn đánh giá.</p>}
            <button className="redLink">Gửi đánh giá</button>
          </form>
        )
      )}
    </main>
  );
}
