"use client";

import { useActionState } from "react";
import { addWeeklyTemplate, type ScheduleActionState } from "./actions";
import styles from "@/ui/ops.module.css";

type Location = { id: string; city: string; name: string };
type Room = { id: string; locationId: string; name: string; locationName: string; city: string; capacity: number };
type Scenario = { id: string; name: string };

export function SlotForm({ locations, rooms, scenarios }: { locations: Location[]; rooms: Room[]; scenarios: Scenario[] }) {
  const [state, action, pending] = useActionState<ScheduleActionState, FormData>(addWeeklyTemplate, {});
  return <form action={action} className={styles.fields}>
    <label className={styles.field}>Cơ sở<select name="locationId" required defaultValue=""><option value="" disabled>Chọn cơ sở</option>{locations.map((location) => <option value={location.id} key={location.id}>{location.city} · {location.name}</option>)}</select></label>
    <label className={styles.field}>Phòng (nếu đã cấu hình)<select name="roomId" defaultValue=""><option value="">Chưa gắn phòng</option>{rooms.map((room) => <option value={room.id} key={room.id}>{room.city} · {room.locationName} · {room.name} · sức chứa {room.capacity}</option>)}</select></label>
    <label className={styles.field}>Hồ sơ cố định (tuỳ chọn)<select name="scenarioId" defaultValue=""><option value="">Ca mở, khách chọn hồ sơ</option>{scenarios.map((scenario) => <option value={scenario.id} key={scenario.id}>{scenario.name}</option>)}</select></label>
    <label className={styles.field}>Lặp vào thứ<select name="weekday" defaultValue="6">{["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"].map((day, value) => <option value={value} key={day}>{day}</option>)}</select></label>
    <label className={styles.field}>Giờ bắt đầu<input name="startTime" type="time" required /></label>
    <label className={styles.field}>Thời lượng ca (phút)<input name="durationMinutes" type="number" min={30} max={480} step={15} required /></label>
    <label className={styles.field}>Số người tối đa<input name="seatsMax" type="number" min={1} max={20} required /></label>
    <p className={styles.error} aria-live="polite">{state.error ?? (state.done ? "Đã lưu mẫu lịch tuần." : "")}</p>
    <div className={styles.actions}><button className={`${styles.button} ${styles.primary}`} disabled={pending}>{pending ? "Đang lưu…" : "Thêm mẫu tuần"}</button></div>
    <p className={styles.copy}>Mẫu tạo ca lặp trong 4 tuần tới theo giờ Việt Nam. Chỉ ca tương lai, cơ sở đang hoạt động và hồ sơ được hỗ trợ mới nhận yêu cầu.</p>
  </form>;
}
