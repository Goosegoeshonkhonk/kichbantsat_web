import { describe, expect, it } from "vitest";
import { buildDemoSlots, DEMO_LOCATIONS, DEMO_NEWS, DEMO_PREFIX, DEMO_WEEKLY_TEMPLATES } from "@/db/seed/demo-data";

describe("demo data", () => {
  it("marks every demo location and news post with the demo prefix so removal can find them", () => {
    expect(DEMO_LOCATIONS.length).toBeGreaterThan(0);
    expect(DEMO_NEWS.length).toBeGreaterThan(0);
    for (const location of DEMO_LOCATIONS) expect(location.slug.startsWith(DEMO_PREFIX)).toBe(true);
    for (const post of DEMO_NEWS) expect(post.slug.startsWith(DEMO_PREFIX)).toBe(true);
  });

  it("keeps every weekly template inside its room and long enough for any scenario when none is fixed", () => {
    for (const location of DEMO_LOCATIONS) {
      for (const template of DEMO_WEEKLY_TEMPLATES) {
        const room = location.rooms[template.roomIndex];
        expect(room, `${location.slug} needs room ${template.roomIndex}`).toBeDefined();
        expect(template.seatsMax).toBeLessThanOrEqual(room.capacity);
        if (!template.scenarioSlug) expect(template.durationMinutes).toBeGreaterThanOrEqual(300);
      }
    }
  });

  it("materializes 28 days of future slots in Vietnam local time", () => {
    // 2026-12-12 is a Saturday; 12:00 UTC is 19:00 in Vietnam, so tonight's 19:00 slot has already started.
    const now = new Date("2026-12-12T12:00:00Z");
    const slots = buildDemoSlots([
      { key: "sat-evening", weekday: 6, startTime: "19:00", durationMinutes: 300 },
      { key: "mon-evening", weekday: 1, startTime: "19:30", durationMinutes: 240 },
    ], now);

    expect(slots.filter((slot) => slot.key === "sat-evening").map((slot) => slot.startAt.toISOString())).toEqual([
      "2026-12-19T12:00:00.000Z",
      "2026-12-26T12:00:00.000Z",
      "2027-01-02T12:00:00.000Z",
    ]);
    expect(slots.filter((slot) => slot.key === "mon-evening").map((slot) => slot.startAt.toISOString())).toEqual([
      "2026-12-14T12:30:00.000Z",
      "2026-12-21T12:30:00.000Z",
      "2026-12-28T12:30:00.000Z",
      "2027-01-04T12:30:00.000Z",
    ]);
    for (const slot of slots) expect(slot.endAt.getTime() - slot.startAt.getTime()).toBe((slot.key === "sat-evening" ? 300 : 240) * 60_000);
  });
});
