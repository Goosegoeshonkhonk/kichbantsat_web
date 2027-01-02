"use client";

import { useActionState } from "react";
import { addRoom, editRoom, type RoomActionState } from "./room-actions";
import styles from "@/ui/ops.module.css";

type Location = { id: string; city: string; name: string };
type Room = { id: string; locationId: string; name: string; capacity: number };

function RoomFields({ nameLabel, name, capacity }: { nameLabel: string; name?: string; capacity?: string | number }) {
  return <>
    <label className={styles.field}>{nameLabel}<input name="name" maxLength={60} autoComplete="off" placeholder="Phòng A" defaultValue={name} required /></label>
    <label className={styles.field}>Sức chứa<input name="capacity" type="number" min={1} max={50} defaultValue={capacity} required /></label>
  </>;
}

function RoomItem({ room }: { room: Room }) {
  const [state, action, pending] = useActionState<RoomActionState, FormData>(editRoom, {});
  return <li><details>
    <summary>{room.name} · {room.capacity} người</summary>
    <form action={action} className={styles.roomForm} aria-label={`Sửa ${room.name}`}>
      <input type="hidden" name="roomId" value={room.id} />
      <RoomFields nameLabel="Tên phòng" name={state.values?.name ?? room.name} capacity={state.values?.capacity ?? room.capacity} />
      <button className={styles.button} disabled={pending}>{pending ? "Đang lưu…" : "Lưu"}</button>
      <button className={styles.button} name="intent" value="delete" formNoValidate disabled={pending}>Xoá phòng</button>
      <p className={styles.error} aria-live="polite">{state.error}</p>
    </form>
  </details></li>;
}

function LocationRooms({ location, rooms, open }: { location: Location; rooms: Room[]; open: boolean }) {
  const [state, action, pending] = useActionState<RoomActionState, FormData>(addRoom, {});
  return <details className={styles.roomPlace} open={open}>
    <summary>{location.city} · {location.name} <small>{rooms.length ? `${rooms.length} phòng` : "chưa có phòng"}</small></summary>
    {rooms.length > 0 && <ul className={styles.roomList}>{rooms.map((room) => <RoomItem room={room} key={room.id} />)}</ul>}
    <form action={action} className={styles.roomForm} aria-label={`Thêm phòng cho ${location.name}`}>
      <input type="hidden" name="locationId" value={location.id} />
      <RoomFields nameLabel="Tên phòng mới" name={state.values?.name} capacity={state.values?.capacity} />
      <button className={`${styles.button} ${styles.primary}`} disabled={pending}>{pending ? "Đang thêm…" : "Thêm phòng"}</button>
      <p className={styles.error} aria-live="polite">{state.error}</p>
    </form>
  </details>;
}

export function RoomManager({ locations, rooms, selectedLocationId }: { locations: Location[]; rooms: Room[]; selectedLocationId?: string }) {
  const shown = selectedLocationId ? locations.filter((location) => location.id === selectedLocationId) : locations;
  return <section className={styles.scheduleList} aria-labelledby="phong">
    <h2 id="phong">Phòng</h2>
    <p className={styles.copy}>Ca chỉ xuất được khi đã gán phòng. Khách không thấy tên phòng.</p>
    {shown.map((location) => <LocationRooms key={location.id} location={location} open={location.id === selectedLocationId}
      rooms={rooms.filter((room) => room.locationId === location.id)} />)}
  </section>;
}
