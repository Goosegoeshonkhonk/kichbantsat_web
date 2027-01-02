import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { bookingSubmitLimits, bookings, locations, outboxEvents, scenarioLocations, scenarios, slots } from "@/db/schema";
import { createPublicBooking, listPublicLocationSchedule } from "@/modules/booking";

const hasDb = Boolean(process.env.DATABASE_URL);
const fixture = {
  locationId: randomUUID(),
  scenarioId: randomUUID(),
  slotId: randomUUID(),
  tag: randomUUID().slice(0, 10),
  clientKeys: [randomUUID().replaceAll("-", ""), randomUUID().replaceAll("-", "")],
};

const baseInput = () => ({
  locationId: fixture.locationId,
  scenarioId: fixture.scenarioId,
  slotId: fixture.slotId,
  npcRequested: false,
  costumeRequested: false,
  consent: true as const,
});

describe.skipIf(!hasDb)("party size on public bookings (dev database)", () => {
  beforeAll(async () => {
    await withService(async (tx) => {
      await tx.insert(locations).values({ id: fixture.locationId, city: "Test", name: `Party size ${fixture.tag}`, slug: `party-size-${fixture.tag}`, active: true });
      await tx.insert(scenarios).values({
        id: fixture.scenarioId, slug: `party-size-${fixture.tag}`, name: `Party size ${fixture.tag}`, difficulty: 1,
        playersMin: 5, playersMax: 7, durationMin: 60, durationMax: 120, priceDay: 0, priceNight: 0, status: "published",
      });
      await tx.insert(scenarioLocations).values({ scenarioId: fixture.scenarioId, locationId: fixture.locationId });
      await tx.insert(slots).values({
        id: fixture.slotId, locationId: fixture.locationId, scenarioId: fixture.scenarioId, scenarioConfirmed: true,
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000), endAt: new Date(Date.now() + 26 * 60 * 60 * 1000),
        seatsMax: 10, seatsHeld: 0, status: "open",
      });
    });
  });

  afterAll(async () => {
    await withService(async (tx) => {
      const rows = await tx.select({ id: bookings.id }).from(bookings).where(eq(bookings.slotId, fixture.slotId));
      if (rows.length) await tx.delete(outboxEvents).where(inArray(sql`${outboxEvents.payload}->>'targetId'`, rows.map((row) => row.id)));
      await tx.delete(bookings).where(eq(bookings.slotId, fixture.slotId));
      await tx.delete(bookingSubmitLimits).where(inArray(bookingSubmitLimits.key, fixture.clientKeys));
      await tx.delete(slots).where(eq(slots.id, fixture.slotId));
      await tx.delete(scenarioLocations).where(eq(scenarioLocations.scenarioId, fixture.scenarioId));
      await tx.delete(scenarios).where(eq(scenarios.id, fixture.scenarioId));
      await tx.delete(locations).where(eq(locations.id, fixture.locationId));
    });
  });

  it("holds seats for a pair on a five-to-seven player script so the shop can match them with others", async () => {
    const result = await createPublicBooking({ ...baseInput(), mode: "open", playerCount: 2, name: "Party size pair", phone: "0900000001" }, fixture.clientKeys[0]);

    expect(result.ok).toBe(true);
    const [slot] = await withService((tx) => tx.select({ seatsHeld: slots.seatsHeld }).from(slots).where(eq(slots.id, fixture.slotId)));
    expect(slot?.seatsHeld).toBe(2);
  });

  it("tells guests on the location schedule how many have gathered against the script's minimum", async () => {
    const schedule = await listPublicLocationSchedule(`party-size-${fixture.tag}`);

    expect(schedule.find((slot) => slot.id === fixture.slotId)).toMatchObject({ seatsHeld: 2, scenarioPlayersMin: 5 });
  });

  it("still refuses a group larger than the script's maximum", async () => {
    const result = await createPublicBooking({ ...baseInput(), playerCount: 8, name: "Party size crowd", phone: "0900000002" }, fixture.clientKeys[1]);

    expect(result).toEqual({ ok: false, reason: "invalid" });
  });
});
