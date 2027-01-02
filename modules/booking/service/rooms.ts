import { and, eq, gt, ne, sql } from "drizzle-orm";
import { newRoomSchema, roomEditSchema, type NewRoomInput, type RoomEditInput, type RoomResult } from "@/contracts/room";
import { withService, type Db } from "@/db/client";
import { auditLog, locations, rooms, slots, slotTemplates } from "@/db/schema";

const fold = (name: string) => name.toLocaleLowerCase("vi");

/** Locks the location first, so two people adding the same name are checked one after the other. */
async function nameTaken(tx: Db, locationId: string, name: string, exceptRoomId?: string) {
  await tx.select({ id: locations.id }).from(locations).where(eq(locations.id, locationId)).for("no key update");
  const others = await tx.select({ name: rooms.name }).from(rooms)
    .where(and(eq(rooms.locationId, locationId), exceptRoomId ? ne(rooms.id, exceptRoomId) : undefined));
  return others.some((room) => fold(room.name) === fold(name));
}

export async function createRoom(input: NewRoomInput, actorStaffId: string): Promise<RoomResult> {
  const parsed = newRoomSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const values = parsed.data;
  return withService(async (tx) => {
    const [location] = await tx.select({ id: locations.id }).from(locations).where(and(eq(locations.id, values.locationId), eq(locations.active, true)));
    if (!location) return { ok: false, reason: "invalid" };
    if (await nameTaken(tx, values.locationId, values.name)) return { ok: false, reason: "duplicate" };
    const [created] = await tx.insert(rooms).values(values).returning({ id: rooms.id });
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "rooms", rowId: created.id, action: "create", after: values });
    return { ok: true, id: created.id };
  });
}

export async function updateRoom(input: RoomEditInput, actorStaffId: string): Promise<RoomResult> {
  const parsed = roomEditSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { roomId, name, capacity } = parsed.data;
  return withService(async (tx) => {
    const [room] = await tx.select().from(rooms).where(eq(rooms.id, roomId)).for("update");
    if (!room) return { ok: false, reason: "invalid" };
    if (await nameTaken(tx, room.locationId, name, roomId)) return { ok: false, reason: "duplicate" };
    if (capacity < room.capacity) {
      const [session] = await tx.select({ id: slots.id }).from(slots)
        .where(and(eq(slots.roomId, roomId), eq(slots.status, "open"), gt(slots.startAt, sql`now()`), gt(slots.seatsMax, capacity))).limit(1);
      // A paused template counts too: turning it back on does not check the room again.
      const [template] = await tx.select({ id: slotTemplates.id }).from(slotTemplates)
        .where(and(eq(slotTemplates.roomId, roomId), gt(slotTemplates.seatsMax, capacity))).limit(1);
      if (session || template) return { ok: false, reason: "too_small" };
    }
    await tx.update(rooms).set({ name, capacity }).where(eq(rooms.id, roomId));
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "rooms", rowId: roomId, action: "update", before: { name: room.name, capacity: room.capacity }, after: { name, capacity } });
    return { ok: true, id: roomId };
  });
}

/** Only for a room added by mistake: deleting a used one would blank the room on its sessions. */
export async function deleteRoom(roomId: string, actorStaffId: string): Promise<RoomResult> {
  if (!roomEditSchema.shape.roomId.safeParse(roomId).success) return { ok: false, reason: "invalid" };
  return withService(async (tx) => {
    const [room] = await tx.select().from(rooms).where(eq(rooms.id, roomId)).for("update");
    if (!room) return { ok: false, reason: "invalid" };
    const [session] = await tx.select({ id: slots.id }).from(slots).where(eq(slots.roomId, roomId)).limit(1);
    const [template] = await tx.select({ id: slotTemplates.id }).from(slotTemplates).where(eq(slotTemplates.roomId, roomId)).limit(1);
    if (session || template) return { ok: false, reason: "in_use" };
    await tx.delete(rooms).where(eq(rooms.id, roomId));
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "rooms", rowId: roomId, action: "delete", before: { locationId: room.locationId, name: room.name, capacity: room.capacity } });
    return { ok: true, id: roomId };
  });
}
