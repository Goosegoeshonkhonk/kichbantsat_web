import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { bookingSubmitLimits, bookings, locations, outboxEvents, scenarioLocations, scenarios, slots } from "@/db/schema";
import { createPublicBooking } from "@/modules/booking";

const hasDb = Boolean(process.env.DATABASE_URL);
const fixture = {
  locationId: randomUUID(),
  scenarioId: randomUUID(),
  slotId: randomUUID(),
  tag: randomUUID().slice(0, 10),
  clientKeys: [randomUUID().replaceAll("-", ""), randomUUID().replaceAll("-", "")],
};

describe.skipIf(!hasDb)("public booking capacity on the dev database", () => {
  beforeAll(async () => {
    await withService(async (tx) => {
      await tx.insert(locations).values({
        id: fixture.locationId,
        city: "Test",
        name: `Booking race ${fixture.tag}`,
        slug: `booking-race-${fixture.tag}`,
        active: true,
      });
      await tx.insert(scenarios).values({
        id: fixture.scenarioId,
        slug: `booking-race-${fixture.tag}`,
        name: `Booking race ${fixture.tag}`,
        difficulty: 1,
        playersMin: 1,
        playersMax: 6,
        durationMin: 60,
        durationMax: 120,
        priceDay: 0,
        priceNight: 0,
        status: "published",
      });
      await tx.insert(scenarioLocations).values({ scenarioId: fixture.scenarioId, locationId: fixture.locationId });
      await tx.insert(slots).values({
        id: fixture.slotId,
        locationId: fixture.locationId,
        scenarioId: fixture.scenarioId,
        scenarioConfirmed: true,
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 26 * 60 * 60 * 1000),
        seatsMax: 4,
        seatsHeld: 2,
        status: "open",
      });
    });
  });

  afterAll(async () => {
    await withService(async (tx) => {
      const rows = await tx.select({ id: bookings.id }).from(bookings).where(eq(bookings.slotId, fixture.slotId));
      await tx.delete(outboxEvents).where(inArray(sql`${outboxEvents.payload}->>'targetId'`, rows.map((row) => row.id)));
      await tx.delete(bookings).where(eq(bookings.slotId, fixture.slotId));
      await tx.delete(bookingSubmitLimits).where(inArray(bookingSubmitLimits.key, fixture.clientKeys));
      await tx.delete(slots).where(eq(slots.id, fixture.slotId));
      await tx.delete(scenarioLocations).where(eq(scenarioLocations.scenarioId, fixture.scenarioId));
      await tx.delete(scenarios).where(eq(scenarios.id, fixture.scenarioId));
      await tx.delete(locations).where(eq(locations.id, fixture.locationId));
    });
  });

  it("allows exactly one of two groups to reserve the final two seats", async () => {
    const baseInput = {
      locationId: fixture.locationId,
      scenarioId: fixture.scenarioId,
      slotId: fixture.slotId,
      playerCount: 2,
      npcRequested: false,
      costumeRequested: false,
      consent: true as const,
    };
    const results = await Promise.all([
      createPublicBooking({ ...baseInput, name: "Booking race A", phone: "0900000000" }, fixture.clientKeys[0]),
      createPublicBooking({ ...baseInput, name: "Booking race B", phone: "0910000000" }, fixture.clientKeys[1]),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok && result.reason === "full")).toHaveLength(1);
    const [slot] = await withService((tx) => tx.select({ seatsHeld: slots.seatsHeld }).from(slots).where(eq(slots.id, fixture.slotId)));
    const rows = await withService((tx) => tx.select({ id: bookings.id }).from(bookings).where(eq(bookings.slotId, fixture.slotId)));
    expect(slot?.seatsHeld).toBe(4);
    expect(rows).toHaveLength(1);
  });
});
