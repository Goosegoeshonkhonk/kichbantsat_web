import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { bookings, locations, scenarios, slots } from "@/db/schema";
import { countBookingsNeedingContact, listBookingsNeedingContact } from "@/modules/booking";

// The portal navigation shows this count next to "Cần xử lý"; it must match the list on that page.
const hasDb = Boolean(process.env.DATABASE_URL);
const tag = randomUUID().slice(0, 8).toUpperCase();
const fixture = { locationId: randomUUID(), scenarioId: randomUUID(), slotId: randomUUID() };

describe.skipIf(!hasDb)("count of bookings waiting for contact", () => {
  beforeAll(async () => {
    const startAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    await withService(async (tx) => {
      await tx.insert(locations).values({ id: fixture.locationId, city: "Test", name: `Đếm ${tag}`, slug: `dem-${tag.toLowerCase()}` });
      await tx.insert(scenarios).values({
        id: fixture.scenarioId, slug: `dem-${tag.toLowerCase()}`, name: `Đếm ${tag}`, difficulty: 1,
        playersMin: 1, playersMax: 6, durationMin: 60, durationMax: 120, priceDay: 0, priceNight: 0, status: "published",
      });
      await tx.insert(slots).values({ id: fixture.slotId, locationId: fixture.locationId, scenarioId: fixture.scenarioId, startAt, endAt: new Date(startAt.getTime() + 2 * 60 * 60 * 1000), seatsMax: 6, seatsHeld: 3 });
      const booking = (code: string, status: "awaiting_contact" | "confirmed") => ({
        code, slotId: fixture.slotId, scenarioId: fixture.scenarioId, name: "Khách đếm", phone: "0900000000",
        playerCount: 1, status, consentAt: new Date(), consentTextVersion: "test-v1",
      });
      await tx.insert(bookings).values([
        booking(`KBS-A${tag}`, "awaiting_contact"),
        booking(`KBS-B${tag}`, "awaiting_contact"),
        booking(`KBS-C${tag}`, "confirmed"),
      ]);
    });
  });

  afterAll(async () => {
    await withService(async (tx) => {
      await tx.delete(bookings).where(eq(bookings.slotId, fixture.slotId));
      await tx.delete(slots).where(eq(slots.id, fixture.slotId));
      await tx.delete(scenarios).where(eq(scenarios.id, fixture.scenarioId));
      await tx.delete(locations).where(eq(locations.id, fixture.locationId));
    });
  });

  it("counts only bookings still waiting for contact, like the list on Cần xử lý", async () => {
    expect(await countBookingsNeedingContact(fixture.locationId)).toBe(2);
    expect(await listBookingsNeedingContact(fixture.locationId)).toHaveLength(2);
  });

  it("counts every location when none is given", async () => {
    expect(await countBookingsNeedingContact()).toBeGreaterThanOrEqual(2);
  });
});
