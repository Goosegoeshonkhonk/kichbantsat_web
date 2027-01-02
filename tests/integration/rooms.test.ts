import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { auditLog, locations, rooms, slots, slotTemplates, staff } from "@/db/schema";
import { createRoom, createWeeklyTemplate, deleteRoom, listAdminSchedule, updateRoom } from "@/modules/booking";

const [admin, here, there, closed] = Array.from({ length: 4 }, () => randomUUID());
const places = [here, there, closed];
const inDays = (days: number, hours = 0) => new Date(Date.now() + days * 86_400_000 + hours * 3_600_000);
const roomsAt = (locationId: string) => withService((tx) => tx.select().from(rooms).where(eq(rooms.locationId, locationId)));
const add = async (locationId: string, name: string, capacity: number) => {
  const result = await createRoom({ locationId, name, capacity }, admin);
  if (!result.ok) throw new Error(result.reason);
  return result.id;
};

describe.skipIf(!process.env.DATABASE_URL)("rooms of a location", () => {
  beforeAll(() => withService(async (tx) => {
    await tx.insert(staff).values({ id: admin, name: "Room test", email: admin + "@example.test" });
    await tx.insert(locations).values(places.map((id) => ({ id, slug: id, city: "Test", name: "Test " + id.slice(0, 4), active: id !== closed })));
  }));
  afterAll(() => withService(async (tx) => {
    await tx.delete(auditLog).where(eq(auditLog.actorStaffId, admin));
    await tx.delete(slots).where(inArray(slots.locationId, places));
    await tx.delete(slotTemplates).where(inArray(slotTemplates.locationId, places));
    await tx.delete(rooms).where(inArray(rooms.locationId, places));
    await tx.delete(locations).where(inArray(locations.id, places));
    await tx.delete(staff).where(eq(staff.id, admin));
  }));

  it("adds a room that the schedule can use at once", async () => {
    const id = await add(here, "  Phòng   A ", 6);
    expect((await listAdminSchedule(here)).rooms.find((room) => room.id === id)).toMatchObject({ locationId: here, name: "Phòng A", capacity: 6 });
    const template = { locationId: here, roomId: id, scenarioId: null, weekday: 6, startTime: "19:00", durationMinutes: 240 };
    expect(await createWeeklyTemplate({ ...template, seatsMax: 7 }, admin)).toBe(false);
    expect(await createWeeklyTemplate({ ...template, seatsMax: 6 }, admin)).toBe(true);
  });

  it("keeps names apart inside one location, not across locations", async () => {
    await add(there, "Phòng B", 5);
    expect(await createRoom({ locationId: there, name: "phòng b", capacity: 5 }, admin)).toEqual({ ok: false, reason: "duplicate" });
    expect((await createRoom({ locationId: here, name: "Phòng B", capacity: 5 }, admin)).ok).toBe(true);
  });

  it("adds a name only once when two people press the button together", async () => {
    const results = await Promise.all([1, 2].map(() => createRoom({ locationId: there, name: "Phòng đôi", capacity: 4 }, admin)));
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect((await roomsAt(there)).filter((room) => room.name === "Phòng đôi")).toHaveLength(1);
  });

  it("refuses a closed or unknown location and values that make no sense", async () => {
    const good = { locationId: here, name: "Phòng lạ", capacity: 5 };
    for (const bad of [{ locationId: closed }, { locationId: randomUUID() }, { locationId: "x" }, { name: "  " }, { name: "a".repeat(61) }, { capacity: 0 }, { capacity: 51 }, { capacity: 4.5 }, { capacity: Number.NaN }])
      expect(await createRoom({ ...good, ...bad }, admin), JSON.stringify(bad)).toEqual({ ok: false, reason: "invalid" });
    expect((await roomsAt(here)).some((room) => room.name === "Phòng lạ")).toBe(false);
  });

  it("renames and resizes a room, and writes down what it was", async () => {
    const id = await add(there, "Phòng C", 5);
    expect(await updateRoom({ roomId: id, name: "Phòng Trúc", capacity: 8 }, admin)).toEqual({ ok: true, id });
    expect((await roomsAt(there)).find((room) => room.id === id)).toMatchObject({ name: "Phòng Trúc", capacity: 8 });
    expect(await updateRoom({ roomId: id, name: "phòng trúc", capacity: 8 }, admin)).toEqual({ ok: true, id });
    expect(await updateRoom({ roomId: id, name: "Phòng B", capacity: 8 }, admin)).toEqual({ ok: false, reason: "duplicate" });
    expect(await updateRoom({ roomId: randomUUID(), name: "Phòng D", capacity: 8 }, admin)).toEqual({ ok: false, reason: "invalid" });
    const log = await withService((tx) => tx.select().from(auditLog).where(eq(auditLog.rowId, id)).orderBy(auditLog.id));
    expect(log.map((row) => row.action)).toEqual(["create", "update", "update"]);
    expect(log[1]).toMatchObject({ tableName: "rooms", actorStaffId: admin, before: { name: "Phòng C", capacity: 5 }, after: { name: "Phòng Trúc", capacity: 8 } });
  });

  it("does not shrink a room below a coming session or a weekly template, but ignores past sessions", async () => {
    const id = await add(there, "Phòng E", 8);
    const session = { locationId: there, roomId: id, seatsMax: 7 };
    const [coming] = await withService((tx) => tx.insert(slots).values([
      { ...session, startAt: inDays(3), endAt: inDays(3, 4) },
      { ...session, seatsMax: 8, startAt: inDays(-3), endAt: inDays(-3, 4) },
    ]).returning({ id: slots.id }));
    expect(await updateRoom({ roomId: id, name: "Phòng E", capacity: 6 }, admin)).toEqual({ ok: false, reason: "too_small" });
    expect(await updateRoom({ roomId: id, name: "Phòng E", capacity: 7 }, admin)).toEqual({ ok: true, id });
    await withService((tx) => tx.delete(slots).where(eq(slots.id, coming.id)));
    await createWeeklyTemplate({ locationId: there, roomId: id, scenarioId: null, weekday: 1, startTime: "19:00", durationMinutes: 240, seatsMax: 6 }, admin);
    expect(await updateRoom({ roomId: id, name: "Phòng E", capacity: 5 }, admin)).toEqual({ ok: false, reason: "too_small" });
    expect(await updateRoom({ roomId: id, name: "Phòng E", capacity: 6 }, admin)).toEqual({ ok: true, id });
  });

  it("deletes a room nobody used, and keeps one that any session, even a past one, was played in", async () => {
    const spare = await add(there, "Phòng nhầm", 4);
    expect(await deleteRoom(spare, admin)).toEqual({ ok: true, id: spare });
    expect(await deleteRoom(spare, admin)).toEqual({ ok: false, reason: "invalid" });
    const used = await add(there, "Phòng cũ", 4);
    await withService((tx) => tx.insert(slots).values({ locationId: there, roomId: used, seatsMax: 4, startAt: inDays(-9), endAt: inDays(-9, 4), status: "closed" }));
    expect(await deleteRoom(used, admin)).toEqual({ ok: false, reason: "in_use" });
    expect((await roomsAt(there)).some((room) => room.id === used)).toBe(true);
  });
});
