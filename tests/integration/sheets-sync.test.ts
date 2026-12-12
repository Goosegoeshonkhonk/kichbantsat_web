import { randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { bookings, locations, outboxEvents, scenarioLocations, scenarios, sheetSyncLogs, slots } from "@/db/schema";
import { applySheetBookingEdits } from "@/modules/exports";

const hasDb = Boolean(process.env.DATABASE_URL);
const fixture = {
  locationId: randomUUID(),
  scenarioId: randomUUID(),
  slotId: randomUUID(),
  bookingId: randomUUID(),
  bookingCode: `KBS-${randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`,
  tag: randomUUID().slice(0, 10),
  eventIds: [`sheet:${randomUUID()}`, `sheet:${randomUUID()}`],
};

describe.skipIf(!hasDb)("Google Sheets inbound edits on the dev database", () => {
  let previousEnabled: string | undefined;

  beforeAll(async () => {
    previousEnabled = process.env.SHEETS_SYNC_ENABLED;
    process.env.SHEETS_SYNC_ENABLED = "1";
    await withService(async (tx) => {
      await tx.insert(locations).values({ id: fixture.locationId, city: "Test", name: `Sheet sync ${fixture.tag}`, slug: `sheet-sync-${fixture.tag}`, active: true });
      await tx.insert(scenarios).values({
        id: fixture.scenarioId,
        slug: `sheet-sync-${fixture.tag}`,
        name: `Sheet sync ${fixture.tag}`,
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
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 26 * 60 * 60 * 1000),
        seatsMax: 6,
        seatsHeld: 1,
        status: "open",
      });
      await tx.insert(bookings).values({
        id: fixture.bookingId,
        code: fixture.bookingCode,
        slotId: fixture.slotId,
        scenarioId: fixture.scenarioId,
        name: "Sheet sync fixture",
        phone: "0900000000",
        playerCount: 1,
        consentAt: new Date(),
        consentTextVersion: "test-v1",
      });
    });
  });

  afterAll(async () => {
    if (previousEnabled === undefined) delete process.env.SHEETS_SYNC_ENABLED;
    else process.env.SHEETS_SYNC_ENABLED = previousEnabled;
    await withService(async (tx) => {
      const pendingSync = await tx.select({ id: outboxEvents.id }).from(outboxEvents).where(and(
        eq(outboxEvents.type, "sheets.sync"), sql`${outboxEvents.payload}->>'entityId' = ${fixture.bookingId}`,
      ));
      if (pendingSync.length) await tx.delete(outboxEvents).where(inArray(outboxEvents.id, pendingSync.map((event) => event.id)));
      await tx.delete(sheetSyncLogs).where(inArray(sheetSyncLogs.eventId, fixture.eventIds));
      await tx.delete(bookings).where(eq(bookings.id, fixture.bookingId));
      await tx.delete(slots).where(eq(slots.id, fixture.slotId));
      await tx.delete(scenarioLocations).where(eq(scenarioLocations.scenarioId, fixture.scenarioId));
      await tx.delete(scenarios).where(eq(scenarios.id, fixture.scenarioId));
      await tx.delete(locations).where(eq(locations.id, fixture.locationId));
    });
  });

  it("applies only the internal note, restores phone from the website, and ignores a replay", async () => {
    const first = await applySheetBookingEdits(fixture.eventIds[0], [{
      sheet: "Bookings",
      key: fixture.bookingId,
      values: { internal_note: "Gọi lại sau 18:00", customer_phone: "0900000000" },
    }]);
    expect(first).toEqual([{ key: fixture.bookingId, internal_note: "Gọi lại sau 18:00", customer_phone: "0900000000" }]);

    const replay = await applySheetBookingEdits(fixture.eventIds[0], [{
      sheet: "Bookings",
      key: fixture.bookingId,
      values: { internal_note: "Ghi chú cũ được gửi lại" },
    }]);
    expect(replay[0]?.internal_note).toBe("Gọi lại sau 18:00");

    const phoneEdit = await applySheetBookingEdits(fixture.eventIds[1], [{
      sheet: "Bookings",
      key: fixture.bookingId,
      values: { customer_phone: "0999999999" },
    }]);
    expect(phoneEdit[0]?.customer_phone).toBe("0900000000");

    const [booking] = await withService((tx) => tx.select({ phone: bookings.phone, internalNote: bookings.internalNote }).from(bookings).where(eq(bookings.id, fixture.bookingId)));
    const logs = await withService((tx) => tx.select({ eventId: sheetSyncLogs.eventId }).from(sheetSyncLogs).where(inArray(sheetSyncLogs.eventId, fixture.eventIds)));
    const syncOutbox = await withService((tx) => tx.select({ id: outboxEvents.id }).from(outboxEvents).where(and(
      eq(outboxEvents.type, "sheets.sync"), sql`${outboxEvents.payload}->>'entityId' = ${fixture.bookingId}`,
    )));
    expect(booking).toEqual({ phone: "0900000000", internalNote: "Gọi lại sau 18:00" });
    expect(logs).toHaveLength(2);
    expect(syncOutbox).toHaveLength(1);
  });
});
