import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import styles from "@/ui/ops.module.css";
import Link from "next/link";
import { listAdminLocations, listBookingsNeedingContact } from "@/modules/booking";
import { resolveBookingAction } from "./actions";

export const metadata: Metadata = { title: "Cần xử lý", robots: { index: false } };

// Every portal page checks access itself: a layout gate does not keep the page out of the response.
async function NeedsAction({ searchParams }: { searchParams: Promise<{ locationId?: string }> }) {
  await requireRole("admin.enter");
  const [{ locationId }, locations] = await Promise.all([searchParams, listAdminLocations()]);
  const selectedLocationId = locations.some((location) => location.id === locationId) ? locationId : undefined;
  const bookings = await listBookingsNeedingContact(selectedLocationId);
  return (
    <main className={styles.main}>
      <p className={styles.kicker}>QUẢN TRỊ · VẬN HÀNH</p>
      <h1>Cần xử lý</h1>
      <p className={styles.copy}>Các yêu cầu giữ chỗ mới cần tiệm liên hệ và xác nhận lịch.</p>
      <div className={styles.shortcuts}>
        <Link href="/admin/xep-ca">Xếp ca <span>Lịch tuần và giờ rảnh →</span></Link>
        <Link href="/admin/noi-dung">Chỉnh website <span>Hồ sơ, ảnh và cơ sở →</span></Link>
        <Link href="/admin/lich-mo-ban">Lịch mở bán <span>Mẫu tuần và ca chơi →</span></Link>
      </div>
      <form method="get" className={styles.filterForm}>
        <label className={styles.field}>
          Lọc theo cơ sở
          <select name="locationId" defaultValue={selectedLocationId ?? ""}>
            <option value="">Tất cả cơ sở</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.city} · {location.name}
              </option>
            ))}
          </select>
        </label>
        <button className={styles.button}>Lọc yêu cầu</button>
      </form>
      {bookings.length ? (
        bookings.map((booking) => (
          <article className={styles.bookingItem} key={booking.id}>
            <div>
              <p className={styles.kicker}>
                {booking.code} · {booking.city} · {booking.locationName}
              </p>
              <h2>
                {booking.name} <small>{booking.phone}</small>
              </h2>
              <p>
                {booking.scenarioName} · {booking.playerCount} người ·{" "}
                {new Intl.DateTimeFormat("vi-VN", {
                  weekday: "short",
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Ho_Chi_Minh",
                }).format(booking.startAt)}
              </p>
              <p>
                <Link href={`/admin/ca/${booking.slotId}`}>
                  {booking.isMatch ? `Ghép kèo · ${booking.held}/${booking.minimum} người tối thiểu` : "Chi tiết ca"} →
                </Link>{" "}
                {booking.dm && " · Chọn " + booking.dm} {booking.firstTime && " · Lần đầu chơi"}
              </p>
              {(booking.npcRequested || booking.costumeRequested) && (
                <p>
                  Yêu cầu thêm:{" "}
                  {[booking.npcRequested && "NPC", booking.costumeRequested && "trang phục cổ trang"]
                    .filter(Boolean)
                    .join(" · ")}{" "}
                  · cần xác nhận chi phí
                </p>
              )}
            </div>
            <div className={styles.bookingActions}>
              <form action={resolveBookingAction}>
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="decision" value="confirm" />
                <button
                  disabled={booking.isMatch && booking.held < booking.minimum}
                  className={`${styles.button} ${styles.primary}`}
                >
                  Xác nhận lịch
                </button>
              </form>
              <form action={resolveBookingAction}>
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="decision" value="cancel" />
                <button className={styles.button}>Huỷ yêu cầu</button>
              </form>
            </div>
          </article>
        ))
      ) : (
        <div className={styles.notice}>Chưa có yêu cầu giữ chỗ cần xử lý.</div>
      )}
    </main>
  );
}

export default function NeedsActionPage({ searchParams }: { searchParams: Promise<{ locationId?: string }> }) {
  return (
    <Suspense fallback={null}>
      <NeedsAction searchParams={searchParams} />
    </Suspense>
  );
}
