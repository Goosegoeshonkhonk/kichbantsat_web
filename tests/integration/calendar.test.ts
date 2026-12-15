import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { randomUUID } from "node:crypto";
import { inArray, eq } from "drizzle-orm";
import { withService } from "@/db/client";
import { staff, staffRoles, locations, auditLog, slots, rooms, scenarios, scenarioLocations } from "@/db/schema";
import { calendarWeek, editCalendar, updateSlotAssignments } from "@/modules/booking";
import { addDay, vietnam, weekStart } from "@/contracts/calendar";

const [admin, gm, duty, person, other, location, slot, room, script] = Array.from({ length: 9 }, () =>
  randomUUID(),
);
const day = addDay(weekStart(vietnam(new Date()).slice(0, 10)), 9);
const input = {
  roleId: person,
  kind: "free",
  days: [{ day, revision: 0 }],
  windows: [{ from: "09:00", to: "12:00" }],
  note: "Ghi chú riêng",
};
const ids = [admin, gm, other];
describe.skipIf(!process.env.DATABASE_URL)("staff calendar", () => {
  beforeAll(() =>
    withService(async (tx) => {
      await tx.insert(locations).values({ id: location, slug: location, city: "Test", name: "Test" });
      await tx.insert(staff).values(ids.map((id) => ({ id, name: id, email: id + "@example.test" })));
      await tx.insert(staffRoles).values([
        { role: "admin", staffId: admin },
        { id: person, staffId: gm, locationId: location, role: "gm" },
        { id: duty, staffId: gm, locationId: location, role: "page_duty" },
        { staffId: other, role: "gm", locationId: location },
      ]);
      await tx.insert(rooms).values({ id: room, locationId: location, name: "A", capacity: 6 });
      await tx.insert(scenarios).values({
        id: script,
        slug: script,
        name: "Test",
        status: "published",
        difficulty: 1,
        playersMin: 3,
        playersMax: 6,
        durationMin: 60,
        durationMax: 120,
        priceDay: 0,
        priceNight: 0,
      });
      await tx.insert(scenarioLocations).values({ locationId: location, scenarioId: script });
      await tx.insert(slots).values({
        id: slot,
        locationId: location,
        seatsMax: 6,
        startAt: new Date(day + "T09:00+07:00"),
        endAt: new Date(day + "T12:00+07:00"),
      });
    }),
  );
  afterAll(() =>
    withService(async (tx) => {
      await tx.delete(auditLog).where(inArray(auditLog.actorStaffId, ids));
      await tx.delete(slots).where(eq(slots.id, slot));
      await tx.delete(rooms).where(eq(rooms.id, room));
      await tx.delete(scenarios).where(eq(scenarios.id, script));
      await tx.delete(staffRoles).where(inArray(staffRoles.staffId, ids));
      await tx.delete(staff).where(inArray(staff.id, ids));
      await tx.delete(locations).where(eq(locations.id, location));
    }),
  );
  it("rejects impersonation, old days and invalid windows", async () => {
    expect(await calendarWeek(gm, true, location, day)).toBeNull();
    expect(await editCalendar(other, input)).toBeTruthy();
    expect(await editCalendar(gm, { ...input, days: [{ day: "2024-01-02", revision: 0 }] })).toBeTruthy();
    expect(await editCalendar(gm, { ...input, windows: [...input.windows, ...input.windows] })).toBeTruthy();
    expect(await editCalendar(gm, { ...input, kind: "duty", roleId: duty })).toBeTruthy();
  });
  it("writes a week atomically and keeps notes and unassigned shifts private", async () => {
    const changes = { ...input, days: [...input.days, { day: addDay(day, 1), revision: 0 }] };
    expect(await editCalendar(gm, changes)).toBeNull();
    expect(await editCalendar(gm, changes)).toContain("vừa thay đổi");
    const team = await calendarWeek(other, false, location, day);
    expect(team?.entries).toHaveLength(2);
    expect(team?.entries[0].note).toBe("");
    expect(team?.shifts).toEqual([]);
    expect((await calendarWeek(admin, true, location, day))?.entries[0].note).toBe(input.note);
  });
  it("separates page duty from availability, enforcing both conflict directions", async () => {
    const cmd = { ...input, roleId: duty, kind: "duty" };
    const assign = () =>
      updateSlotAssignments({ slotId: slot, guideId: gm, roomId: room, scenarioId: script }, admin);
    expect(await editCalendar(admin, cmd)).toBeNull();
    expect(await assign()).toEqual({ ok: false, reason: "overlap" });
    expect(await editCalendar(admin, { ...cmd, windows: [], days: [{ day, revision: 1 }] })).toBeNull();
    expect(await assign()).toEqual({ ok: true });
    expect(await editCalendar(admin, { ...cmd, days: [{ day, revision: 2 }] })).toContain("trùng giờ");
    expect((await calendarWeek(gm, false, location, day))?.shifts[0].roomName).toBe("A");
  });
});
