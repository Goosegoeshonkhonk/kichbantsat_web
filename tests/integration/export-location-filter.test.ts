import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { bookings, exportLogs, locations, scenarios, slots, staff } from "@/db/schema";
import { createAdminCsvExport } from "@/modules/exports";

const hasDb = Boolean(process.env.DATABASE_URL);
const tag = randomUUID().slice(0, 10);
const fixture = {
  locationId: randomUUID(),
  otherLocationId: randomUUID(),
  scenarioId: randomUUID(),
  staffId: randomUUID(),
  slotId: randomUUID(),
  otherSlotId: randomUUID(),
  bookingId: randomUUID(),
  otherBookingId: randomUUID(),
};

function dateInVietnam(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

describe.skipIf(!hasDb)("CSV export location filter", () => {
  const exportDate = dateInVietnam(new Date(Date.now() + 36 * 60 * 60 * 1000));
  const slotStart = new Date(`${exportDate}T14:00:00+07:00`);
  const slotEnd = new Date(`${exportDate}T16:00:00+07:00`);

  beforeAll(async () => {
    await withService(async (tx) => {
      await tx.insert(locations).values([
        { id: fixture.locationId, city: "Test", name: `CSV ${tag}`, slug: `csv-${tag}` },
        { id: fixture.otherLocationId, city: "Test", name: `CSV khác ${tag}`, slug: `csv-other-${tag}` },
      ]);
      await tx.insert(scenarios).values({
        id: fixture.scenarioId,
        slug: `csv-${tag}`,
        name: `CSV ${tag}`,
        difficulty: 1,
        playersMin: 1,
        playersMax: 6,
        durationMin: 60,
        durationMax: 120,
        priceDay: 0,
        priceNight: 0,
        status: "published",
      });
      await tx.insert(staff).values({ id: fixture.staffId, name: `CSV ${tag}`, email: `csv-${tag}@example.test` });
      await tx.insert(slots).values([
        { id: fixture.slotId, locationId: fixture.locationId, scenarioId: fixture.scenarioId, startAt: slotStart, endAt: slotEnd, seatsMax: 6, seatsHeld: 1 },
        { id: fixture.otherSlotId, locationId: fixture.otherLocationId, scenarioId: fixture.scenarioId, startAt: slotStart, endAt: slotEnd, seatsMax: 6, seatsHeld: 1 },
      ]);
      await tx.insert(bookings).values([
        { id: fixture.bookingId, code: `KBS-${tag.toUpperCase()}`, slotId: fixture.slotId, scenarioId: fixture.scenarioId, name: "Khách cơ sở A", phone: "0900000000", playerCount: 1, status: "confirmed", consentAt: new Date(), consentTextVersion: "test-v1" },
        { id: fixture.otherBookingId, code: `KBS-X${tag.toUpperCase()}`, slotId: fixture.otherSlotId, scenarioId: fixture.scenarioId, name: "Khách cơ sở B", phone: "0910000000", playerCount: 1, status: "confirmed", consentAt: new Date(), consentTextVersion: "test-v1" },
      ]);
    });
  });

  afterAll(async () => {
    await withService(async (tx) => {
      await tx.delete(exportLogs).where(eq(exportLogs.exportedBy, fixture.staffId));
      await tx.delete(bookings).where(eq(bookings.slotId, fixture.slotId));
      await tx.delete(bookings).where(eq(bookings.slotId, fixture.otherSlotId));
      await tx.delete(slots).where(eq(slots.id, fixture.slotId));
      await tx.delete(slots).where(eq(slots.id, fixture.otherSlotId));
      await tx.delete(staff).where(eq(staff.id, fixture.staffId));
      await tx.delete(scenarios).where(eq(scenarios.id, fixture.scenarioId));
      await tx.delete(locations).where(eq(locations.id, fixture.locationId));
      await tx.delete(locations).where(eq(locations.id, fixture.otherLocationId));
    });
  });

  it("exports only the selected location and records that location in the audit row", async () => {
    const result = await createAdminCsvExport({ entity: "bookings", fromDate: exportDate, toDate: exportDate, locationId: fixture.locationId }, fixture.staffId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.filename).toBe(`bookings-${exportDate}-${exportDate}-csv-${tag}.csv`);
    expect(result.csv).toContain(`KBS-${tag.toUpperCase()}`);
    expect(result.csv).not.toContain(`KBS-X${tag.toUpperCase()}`);

    const [log] = await withService((tx) => tx.select({ locationId: exportLogs.locationId }).from(exportLogs).where(eq(exportLogs.exportedBy, fixture.staffId)));
    expect(log?.locationId).toBe(fixture.locationId);
  });
});
