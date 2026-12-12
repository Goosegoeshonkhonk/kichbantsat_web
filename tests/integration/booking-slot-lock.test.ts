import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb, withService } from "@/db/client";
import { auditLog, bookingPayments, bookings, locations, scenarios, sessions, slots, staff } from "@/db/schema";
import { recordBookingDeposit } from "@/modules/booking";

const hasDb = Boolean(process.env.DATABASE_URL);
const fixture = {
  locationId: randomUUID(),
  scenarioId: randomUUID(),
  slotId: randomUUID(),
  bookingId: randomUUID(),
  staffId: randomUUID(),
  tag: randomUUID().slice(0, 10),
};

describe.skipIf(!hasDb)("booking writes serialize with session export", () => {
  beforeAll(async () => {
    await withService(async (tx) => {
      await tx.insert(locations).values({
        id: fixture.locationId,
        city: "Test",
        name: `Lock test ${fixture.tag}`,
        slug: `lock-test-${fixture.tag}`,
      });
      await tx.insert(scenarios).values({
        id: fixture.scenarioId,
        slug: `lock-test-${fixture.tag}`,
        name: `Lock test ${fixture.tag}`,
        difficulty: 1,
        playersMin: 1,
        playersMax: 6,
        durationMin: 60,
        durationMax: 120,
        priceDay: 0,
        priceNight: 0,
        status: "published",
      });
      await tx.insert(staff).values({ id: fixture.staffId, name: "Lock test", email: `lock-${fixture.tag}@example.test` });
      await tx.insert(slots).values({
        id: fixture.slotId,
        locationId: fixture.locationId,
        scenarioId: fixture.scenarioId,
        scenarioConfirmed: true,
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 26 * 60 * 60 * 1000),
        seatsMax: 6,
        seatsHeld: 1,
      });
      await tx.insert(bookings).values({
        id: fixture.bookingId,
        code: `KBS-${fixture.tag.toUpperCase()}`,
        slotId: fixture.slotId,
        scenarioId: fixture.scenarioId,
        name: "Lock test",
        phone: "0900000000",
        playerCount: 1,
        status: "confirmed",
        depositExempt: true,
        consentAt: new Date(),
        consentTextVersion: "test-v1",
      });
    });
  });

  afterAll(async () => {
    await withService(async (tx) => {
      await tx.delete(auditLog).where(eq(auditLog.actorStaffId, fixture.staffId));
      await tx.delete(sessions).where(eq(sessions.slotId, fixture.slotId));
      await tx.delete(bookingPayments).where(eq(bookingPayments.bookingId, fixture.bookingId));
      await tx.delete(bookings).where(eq(bookings.id, fixture.bookingId));
      await tx.delete(slots).where(eq(slots.id, fixture.slotId));
      await tx.delete(staff).where(eq(staff.id, fixture.staffId));
      await tx.delete(scenarios).where(eq(scenarios.id, fixture.scenarioId));
      await tx.delete(locations).where(eq(locations.id, fixture.locationId));
    });
  });

  it("does not record a deposit after a session is exported while the writer waits on the slot lock", async () => {
    let depositWrite: Promise<boolean> | undefined;
    await getDb().transaction(async (tx) => {
      await tx.select({ id: slots.id }).from(slots).where(eq(slots.id, fixture.slotId)).for("update");

      depositWrite = recordBookingDeposit({
        bookingId: fixture.bookingId,
        amount: 100_000,
        method: "transfer",
        note: "lock integration test",
      }, fixture.staffId);

      const lockWait = await Promise.race([
        depositWrite.then(() => false),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 150)),
      ]);
      expect(lockWait).toBe(true);

      await tx.insert(sessions).values({
        slotId: fixture.slotId,
        code: `CA-${fixture.tag.toUpperCase()}`,
        exportedBy: fixture.staffId,
      });
    });

    await expect(depositWrite).resolves.toBe(false);
    const payments = await withService((tx) => tx.select().from(bookingPayments).where(eq(bookingPayments.bookingId, fixture.bookingId)));
    expect(payments).toEqual([]);
  });
});
