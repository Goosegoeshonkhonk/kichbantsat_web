import type { Metadata } from "next";
import { Suspense } from "react";
import { closeSlotAction, generateSlotsAction, toggleTemplateAction } from "./actions";
import { RoomManager } from "./RoomManager";
import { SlotForm } from "./SlotForm";
import { requireRole } from "@/lib/auth/require-role";
import { listAdminSchedule } from "@/modules/booking";
import styles from "@/ui/ops.module.css";

export const metadata: Metadata = { title: "Lịch mở bán", robots: { index: false } };

async function ScheduleManager({ searchParams }: { searchParams: Promise<{ locationId?: string }> }) {
  await requireRole("admin.enter");
  const { locationId: requestedLocationId } = await searchParams;
  const data = await listAdminSchedule(requestedLocationId);
  const selectedLocationId = data.locations.some((location) => location.id === requestedLocationId) ? requestedLocationId : undefined;
  return <main className={styles.main}>
    <p className={styles.kicker}>QUẢN TRỊ · LỊCH</p><h1>Lịch mở bán</h1>
    <a className={styles.button} href={"/admin/xep-ca?coSo="+(selectedLocationId??"")}>Xem lịch tuần và xếp ca →</a>
    <p className={styles.copy}>Tạo mẫu lặp theo thứ và giờ, rồi sinh ca trong 4 tuần. Chọn cơ sở để xem lịch riêng.</p>
    <form method="get" className={styles.fields}>
      <label className={styles.field}>Lọc lịch theo cơ sở<select name="locationId" defaultValue={selectedLocationId ?? ""}><option value="">Tất cả cơ sở</option>{data.locations.map((location) => <option value={location.id} key={location.id}>{location.city} · {location.name}</option>)}</select></label>
      <button className={styles.button}>Lọc lịch</button>
    </form>
    <RoomManager locations={data.locations} rooms={data.rooms} selectedLocationId={selectedLocationId} />
    <details className={styles.install}><summary>+ Tạo mẫu mở bán</summary>{data.locations.length ? <SlotForm locations={data.locations} rooms={data.rooms} scenarios={data.scenarios} /> : <div className={styles.notice}>Chưa có cơ sở hoạt động để mở lịch.</div>}</details>
    <section className={styles.scheduleList}>
      <div className={styles.scheduleHeading}><h2>Mẫu tuần</h2><form action={generateSlotsAction}><button className={`${styles.button} ${styles.primary}`}>Sinh ca 4 tuần</button></form></div>
      {data.templates.length ? data.templates.map((template) => <article className={styles.scheduleItem} key={template.id}>
        <div><strong>{template.locationName} · {template.city} · {["CN", "T2", "T3", "T4", "T5", "T6", "T7"][template.weekday]} {template.startTime}</strong><p>{template.durationMinutes} phút · {template.seatsMax} người · {template.scenarioName ?? "Khách chọn hồ sơ"}</p><small>{template.roomName ?? "Chưa gắn phòng"} · {template.active ? "Đang lặp" : "Đã tạm dừng"}</small></div>
        <form action={toggleTemplateAction}><input type="hidden" name="templateId" value={template.id} /><input type="hidden" name="active" value={template.active ? "false" : "true"} /><button className={styles.button}>{template.active ? "Tạm dừng mẫu" : "Bật lại mẫu"}</button></form>
      </article>) : <p className={styles.copy}>Chưa có mẫu tuần nào.</p>}
    </section>
    <section className={styles.scheduleList}>
      <h2>Ca trong 30 ngày</h2>
      {data.slots.length ? data.slots.map((slot) => <article className={styles.scheduleItem} key={slot.id}>
        <div><strong>{slot.locationName} · {slot.city}</strong><p>{new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(slot.startAt)} · {slot.scenarioName ?? "Chưa chốt hồ sơ"}</p><small>{slot.seatsHeld}/{slot.seatsMax} người · {slot.status === "open" ? "Đang mở" : "Đã đóng"}</small></div>
        <div className={styles.staffActions}><a className={styles.button} href={`/admin/ca/${slot.id}`}>Điều kiện & xuất ca</a>{slot.status === "open" && <form action={closeSlotAction}><input type="hidden" name="slotId" value={slot.id} /><button className={styles.button}>Đóng ca</button></form>}</div>
      </article>) : <p className={styles.copy}>Chưa có ca nào trong 30 ngày tới.</p>}
    </section>
  </main>;
}

export default function SchedulePage({ searchParams }: { searchParams: Promise<{ locationId?: string }> }) {
  return <Suspense fallback={null}><ScheduleManager searchParams={searchParams} /></Suspense>;
}
