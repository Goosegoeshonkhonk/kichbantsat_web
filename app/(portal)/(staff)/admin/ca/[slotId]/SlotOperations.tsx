"use client";

import { useActionState } from "react";
import { addDeposit, depositExemption, exportSessionAction, saveAssignments, saveGroupChatUrl, type OpsActionState } from "./actions";
import styles from "@/ui/ops.module.css";

type Ops = Awaited<ReturnType<typeof import("@/modules/booking").getAdminSlotOperations>>;
type Booking = NonNullable<Ops>["bookings"][number];
const CHECK_LABELS = { enoughPlayers: "Đủ người", deposits: "Cọc hoặc miễn cọc", scenario: "Đã chốt hồ sơ", guide: "Đã gán người dẫn", room: "Đã gán phòng" } as const;
const money = (amount: number) => new Intl.NumberFormat("vi-VN").format(amount);

function BookingFinancialActions({ booking, slotId }: { booking: Booking; slotId: string }) {
  const [depositState, depositAction, depositPending] = useActionState<OpsActionState, FormData>(addDeposit, {});
  const [exemptionState, exemptionAction, exemptionPending] = useActionState<OpsActionState, FormData>(depositExemption, {});

  return <div className={styles.staffActions}>
    <form action={depositAction}>
      <input type="hidden" name="bookingId" value={booking.id} />
      <input type="hidden" name="slotId" value={slotId} />
      <label className={styles.resetPassword}>Ghi nhận cọc (đ)<input name="amount" type="number" min={1} max={1000000000} required /></label>
      <label className={styles.resetPassword}>Hình thức<select name="method" defaultValue="transfer"><option value="transfer">Chuyển khoản</option><option value="cash">Tiền mặt</option><option value="other">Khác</option></select></label>
      <button className={styles.button} disabled={depositPending}>{depositPending ? "Đang lưu…" : "Ghi cọc"}</button>
    </form>
    <p className={depositState.error ? styles.error : styles.success} aria-live="polite" role={depositState.error ? "alert" : undefined}>{depositState.error ?? depositState.message}</p>
    <form action={exemptionAction}>
      <input type="hidden" name="bookingId" value={booking.id} />
      <input type="hidden" name="slotId" value={slotId} />
      <input type="hidden" name="exempt" value={booking.depositExempt ? "false" : "true"} />
      <button className={styles.button} disabled={exemptionPending}>{exemptionPending ? "Đang lưu…" : booking.depositExempt ? "Bỏ miễn cọc" : "Miễn cọc"}</button>
    </form>
    <p className={exemptionState.error ? styles.error : styles.success} aria-live="polite" role={exemptionState.error ? "alert" : undefined}>{exemptionState.error ?? exemptionState.message}</p>
  </div>;
}

export function SlotOperations({ slotId, data }: { slotId: string; data: NonNullable<Ops> }) {
  const [assignmentState, assignmentAction, assignmentPending] = useActionState<OpsActionState, FormData>(saveAssignments, {});
  const [exportState, exportAction, exportPending] = useActionState<OpsActionState, FormData>(exportSessionAction, {});
  const [groupChatState, groupChatAction, groupChatPending] = useActionState<OpsActionState, FormData>(saveGroupChatUrl, {});
  const readiness = data.readiness;
  const checks = readiness?.checks;
  return <>
    <section className={styles.conditions} aria-label="Năm điều kiện xuất ca">
      {checks && Object.entries(checks).map(([key, passed]) => <span className={passed ? styles.conditionReady : styles.conditionPending} key={key}>{passed ? "✓" : "○"} {CHECK_LABELS[key as keyof typeof CHECK_LABELS]}</span>)}
    </section>
    <section className={styles.staffCreate}>
      <h2>Chốt hồ sơ và phân công</h2>
      <form action={assignmentAction} className={styles.fields}>
        <input type="hidden" name="slotId" value={slotId} />
        <label className={styles.field}>Hồ sơ<select name="scenarioId" defaultValue={data.slot.scenarioId ?? ""} required><option value="" disabled>Chọn hồ sơ để chốt</option>{data.scenarios.map((item) => <option value={item.id} key={item.id}>{item.name} · tối thiểu {item.playersMin} người</option>)}</select></label>
        <label className={styles.field}>Người dẫn<select name="guideId" defaultValue={data.slot.assignedStaffId ?? ""} required><option value="" disabled>Chọn người dẫn</option>{data.guides.map((guide) => <option value={guide.id} key={guide.id}>{guide.name}</option>)}</select></label>
        <label className={styles.field}>Phòng<select name="roomId" defaultValue={data.slot.roomId ?? ""} required><option value="" disabled>Chọn phòng</option>{data.rooms.map((room) => <option value={room.id} key={room.id}>{room.name} · sức chứa {room.capacity}</option>)}</select></label>
        <p className={styles.error} aria-live="polite">{assignmentState.error ?? assignmentState.message}</p>
        <div className={styles.actions}><button className={`${styles.button} ${styles.primary}`} disabled={assignmentPending}>{assignmentPending ? "Đang lưu…" : "Lưu phân công"}</button></div>
      </form>
      {assignmentState.warning && <div className={styles.exportBox} role="alert">
        <p>Người dẫn đã có ca cách dưới 4 giờ. Hãy xác nhận với người dẫn trước khi tiếp tục.</p>
        <form action={assignmentAction}>
          <input type="hidden" name="slotId" value={assignmentState.warning.slotId} />
          <input type="hidden" name="scenarioId" value={assignmentState.warning.scenarioId} />
          <input type="hidden" name="guideId" value={assignmentState.warning.guideId} />
          <input type="hidden" name="roomId" value={assignmentState.warning.roomId} />
          <input type="hidden" name="confirmShortGuideGap" value="true" />
          <button className={`${styles.button} ${styles.primary}`} disabled={assignmentPending}>{assignmentPending ? "Đang xác nhận…" : "Xác nhận vẫn gán người dẫn này"}</button>
        </form>
      </div>}
    </section>
    <section className={styles.staffCreate}>
      <h2>Nhóm chat của ca</h2>
      <p className={styles.copy}>Tạo nhóm khách bằng tay rồi lưu liên kết HTTPS. Nhân viên được phân công sẽ thấy liên kết sau khi ca được xuất.</p>
      <form action={groupChatAction} className={styles.fields}>
        <input type="hidden" name="slotId" value={slotId} />
        <label className={styles.field}>Đường dẫn nhóm<input name="groupChatUrl" type="url" inputMode="url" maxLength={2000} defaultValue={data.slot.groupChatUrl ?? ""} placeholder="https://…" /></label>
        <p className={styles.error} aria-live="polite">{groupChatState.error ?? groupChatState.message}</p>
        <div className={styles.actions}><button className={`${styles.button} ${styles.primary}`} disabled={groupChatPending}>{groupChatPending ? "Đang lưu…" : "Lưu đường dẫn"}</button></div>
      </form>
    </section>
    <section className={styles.scheduleList}>
      <h2>Người đã giữ chỗ</h2>
      {data.bookings.length ? data.bookings.map((booking) => <article className={styles.scheduleItem} key={booking.id}>
        <div><strong>{booking.name} · {booking.phone}</strong><p>{booking.code} · {booking.playerCount} người · {booking.status === "confirmed" ? "Đã xác nhận lịch" : booking.status === "cancelled" ? "Đã huỷ" : "Chưa xác nhận lịch"}</p>
          <p>{[booking.isMatch&&"Ghép kèo",booking.firstTime&&"Lần đầu chơi",booking.requestedDmId&&"Khách đã chọn DM"].filter(Boolean).join(" · ")}</p>
          {(booking.npcRequested || booking.costumeRequested) && <small>{[booking.npcRequested && "NPC", booking.costumeRequested && "Trang phục cổ trang"].filter(Boolean).join(" · ")} · xác nhận chi phí với khách</small>}
          <p>Đã nhận cọc: {money(booking.receivedAmount)}đ {booking.depositExempt ? "· Được miễn cọc" : ""}</p>
        </div>
        {booking.status !== "cancelled" && <BookingFinancialActions booking={booking} slotId={slotId} />}
      </article>) : <p className={styles.copy}>Chưa có booking nào trong ca.</p>}
    </section>
    <section className={styles.exportBox}>
      {data.slot.sessionCode ? <p>Đã xuất ca <strong>{data.slot.sessionCode}</strong></p> : <form action={exportAction}><input type="hidden" name="slotId" value={slotId} /><p className={styles.error} aria-live="polite">{exportState.error ?? exportState.message}</p><button className={`${styles.button} ${styles.primary}`} disabled={exportPending || !readiness?.ready}>{exportPending ? "Đang xuất…" : "Xuất ca cho người dẫn"}</button>{!readiness?.ready && <p className={styles.copy}>Hoàn thành đủ năm điều kiện phía trên để xuất ca.</p>}</form>}
    </section>
  </>;
}
