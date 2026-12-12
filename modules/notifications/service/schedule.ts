import { and, eq, gt, lte, sql } from "drizzle-orm";
import { withService } from "@/db/client";
import { bookings, sessions, slots } from "@/db/schema";
import { enqueue } from "@/modules/system";
import { UNCONTACTED_BOOKING_REMINDER_WINDOWS } from "../domain/contact-reminders";

/** Queue due reminder windows; stable dedupe keys make repeated Cron ticks harmless. */
export async function scheduleDueNotifications() {
  return withService(async (tx) => {
    let queued = 0;
    const bookingWindows = [
      { automationKey: "reminder_24h", lower: "23 hours 55 minutes", upper: "24 hours 5 minutes" },
      { automationKey: "reminder_1h", lower: "55 minutes", upper: "65 minutes" },
    ] as const;
    for (const window of bookingWindows) {
      const due = await tx.select({ bookingId: bookings.id }).from(bookings).innerJoin(slots, eq(slots.id, bookings.slotId))
        .where(and(eq(bookings.status, "confirmed"), gt(slots.startAt, sql`now() + ${sql.raw(`interval '${window.lower}'`)}`), lte(slots.startAt, sql`now() + ${sql.raw(`interval '${window.upper}'`)}`)));
      for (const row of due) {
        await enqueue(tx, "notification.dispatch", { automationKey: window.automationKey, targetType: "booking", targetId: row.bookingId }, `${window.automationKey}:${row.bookingId}`);
        queued += 1;
      }
    }
    for (const window of UNCONTACTED_BOOKING_REMINDER_WINDOWS) {
      const due = await tx.select({ bookingId: bookings.id }).from(bookings).innerJoin(slots, eq(slots.id, bookings.slotId))
        .where(and(
          eq(bookings.status, "awaiting_contact"),
          gt(slots.startAt, sql`now() + (${window.lowerMinutes} * interval '1 minute')`),
          lte(slots.startAt, sql`now() + (${window.upperMinutes} * interval '1 minute')`),
        ));
      for (const row of due) {
        await enqueue(tx, "notification.dispatch", { automationKey: window.automationKey, targetType: "booking", targetId: row.bookingId }, `${window.automationKey}:${row.bookingId}`);
        queued += 1;
      }
    }
    const sessionsDue = await tx.select({ slotId: slots.id }).from(slots).innerJoin(sessions, eq(sessions.slotId, slots.id))
      .where(and(gt(slots.startAt, sql`now() + interval '2 hours 55 minutes'`), lte(slots.startAt, sql`now() + interval '3 hours 5 minutes'`)));
    for (const row of sessionsDue) {
      await enqueue(tx, "notification.dispatch", { automationKey: "session_summary_t3h", targetType: "slot", targetId: row.slotId }, `session_summary_t3h:${row.slotId}`);
      queued += 1;
    }
    return queued;
  });
}
