import { and, asc, eq, gt, inArray, ne, sql } from "drizzle-orm";
import { withService, type Db } from "@/db/client";
import { auditLog, bookingPayments, bookings, locations, rooms, scenarios, sessions, sheetSyncLogs, slots, staff } from "@/db/schema";
import { enqueue } from "@/modules/system";
import { parseSheetsSyncConfig, type SheetsSyncRecord } from "../domain/sheets-sync";

export type SheetsSyncEntity = "booking" | "session";

function sheetsSyncConfigured() {
  return parseSheetsSyncConfig({
    enabled: process.env.SHEETS_SYNC_ENABLED,
    url: process.env.SHEETS_WEBHOOK_URL,
    secret: process.env.SHEETS_WEBHOOK_SECRET,
  }) !== null;
}

/** Queue only an entity reference; customer details are loaded by the handler at delivery time. */
export async function enqueueSheetsSync(tx: Db, entityType: SheetsSyncEntity, entityId: string) {
  if (process.env.SHEETS_SYNC_ENABLED !== "1") return;
  await enqueue(tx, "sheets.sync", { entityType, entityId });
}

export async function enqueueNightlySheetsReconciliation(now = new Date()) {
  if (!sheetsSyncConfigured()) return false;
  const vietnam = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  if (vietnam.getUTCHours() !== 3 || vietnam.getUTCMinutes() > 4) return false;
  const day = `${vietnam.getUTCFullYear()}-${String(vietnam.getUTCMonth() + 1).padStart(2, "0")}-${String(vietnam.getUTCDate()).padStart(2, "0")}`;
  await withService(async (tx) => {
    await enqueue(tx, "sheets.reconcile", { day }, `sheets-reconcile:${day}`);
    await tx.delete(sheetSyncLogs).where(sql`${sheetSyncLogs.updatedAt} < now() - interval '180 days'`);
  });
  return true;
}

export async function queueSheetsReconciliationPage(day: string, entityType: SheetsSyncEntity, cursor?: string) {
  if (!sheetsSyncConfigured()) return { queued: 0, hasMore: false };
  return withService(async (tx) => {
    const rows = entityType === "booking"
      ? await tx.select({ id: bookings.id }).from(bookings).where(and(
          sql`${bookings.createdAt} >= now() - interval '90 days'`, cursor ? gt(bookings.id, cursor) : undefined,
        )).orderBy(asc(bookings.id)).limit(100)
      : await tx.select({ id: sessions.id }).from(sessions).where(and(
          sql`${sessions.exportedAt} >= now() - interval '90 days'`, cursor ? gt(sessions.id, cursor) : undefined,
        )).orderBy(asc(sessions.id)).limit(100);
    for (const row of rows) {
      await enqueue(tx, "sheets.sync", { entityType, entityId: row.id }, `sheets-reconcile:${day}:${entityType}:${row.id}`);
    }
    const last = rows.at(-1)?.id;
    if (rows.length === 100 && last) {
      await enqueue(tx, "sheets.reconcile.page", { day, entityType, cursor: last }, `sheets-reconcile-page:${day}:${entityType}:${last}`);
    }
    return { queued: rows.length, hasMore: rows.length === 100 };
  });
}

export async function recordSheetsSyncResult(input: {
  eventId: string;
  entityType: SheetsSyncEntity;
  entityId: string;
  status: "delivered" | "failed";
  error?: string;
}) {
  await withService((tx) => tx.insert(sheetSyncLogs).values({
    eventId: input.eventId,
    direction: "outbound",
    entity: input.entityType === "booking" ? "bookings" : "sessions",
    entityId: input.entityId,
    status: input.status,
    lastError: input.error?.slice(0, 1000) ?? null,
  }).onConflictDoUpdate({
    target: sheetSyncLogs.eventId,
    set: {
      status: input.status,
      attempts: sql`${sheetSyncLogs.attempts} + 1`,
      lastError: input.error?.slice(0, 1000) ?? null,
      updatedAt: sql`now()`,
    },
  }));
}

export async function listRecentSheetsSyncLogs(limit = 50) {
  return withService((tx) => tx.select({
    eventId: sheetSyncLogs.eventId,
    direction: sheetSyncLogs.direction,
    entity: sheetSyncLogs.entity,
    entityId: sheetSyncLogs.entityId,
    status: sheetSyncLogs.status,
    attempts: sheetSyncLogs.attempts,
    lastError: sheetSyncLogs.lastError,
    updatedAt: sheetSyncLogs.updatedAt,
  }).from(sheetSyncLogs).orderBy(sql`${sheetSyncLogs.updatedAt} desc`).limit(Math.max(1, Math.min(100, limit))));
}

export async function loadSheetsSyncRecords(entityType: SheetsSyncEntity, entityId: string): Promise<SheetsSyncRecord[]> {
  if (entityType === "booking") return withService(async (tx) => {
    const [row] = await tx.select({
      id: bookings.id, code: bookings.code, createdAt: bookings.createdAt, startAt: slots.startAt, endAt: slots.endAt,
      city: locations.city, location: locations.name, scenario: scenarios.name, name: bookings.name, phone: bookings.phone,
      playerCount: bookings.playerCount, status: bookings.status, npc: bookings.npcRequested, costume: bookings.costumeRequested,
      internalNote: bookings.internalNote,
      depositExempt: bookings.depositExempt,
      depositTotal: sql<string>`coalesce(sum(${bookingPayments.amount}), 0)::text`,
    }).from(bookings)
      .innerJoin(slots, eq(slots.id, bookings.slotId))
      .innerJoin(locations, eq(locations.id, slots.locationId))
      .innerJoin(scenarios, eq(scenarios.id, bookings.scenarioId))
      .leftJoin(bookingPayments, eq(bookingPayments.bookingId, bookings.id))
      .where(eq(bookings.id, entityId))
      .groupBy(bookings.id, slots.id, locations.id, scenarios.id);
    if (!row) return [];
    return [{ sheet: "Bookings", key: row.id, values: {
      booking_id: row.id,
      booking_code: row.code,
      created_at: row.createdAt.toISOString(),
      start_at: row.startAt.toISOString(),
      end_at: row.endAt.toISOString(),
      city: row.city,
      location: row.location,
      scenario: row.scenario,
      customer_name: row.name,
      customer_phone: row.phone,
      internal_note: row.internalNote,
      player_count: row.playerCount,
      status: row.status,
      npc_requested: row.npc,
      costume_requested: row.costume,
      deposit_exempt: row.depositExempt,
      deposit_total_vnd: Number(row.depositTotal),
    } }];
  });

  return withService(async (tx) => {
    const [session] = await tx.select({
      id: sessions.id, code: sessions.code, slotId: sessions.slotId,
      startAt: slots.startAt, endAt: slots.endAt, city: locations.city, location: locations.name,
      scenario: scenarios.name, room: rooms.name, guide: staff.name,
    }).from(sessions)
      .innerJoin(slots, eq(slots.id, sessions.slotId))
      .innerJoin(locations, eq(locations.id, slots.locationId))
      .leftJoin(scenarios, eq(scenarios.id, slots.scenarioId))
      .leftJoin(rooms, eq(rooms.id, slots.roomId))
      .leftJoin(staff, eq(staff.id, slots.assignedStaffId))
      .where(eq(sessions.id, entityId));
    if (!session) return [];

    const guestRows = await tx.select({
      id: bookings.id, code: bookings.code, name: bookings.name, phone: bookings.phone,
      playerCount: bookings.playerCount, status: bookings.status,
      npc: bookings.npcRequested, costume: bookings.costumeRequested,
    }).from(bookings).where(and(eq(bookings.slotId, session.slotId), ne(bookings.status, "cancelled")));
    if (!guestRows.length) return [];
    const paymentRows = await tx.select({ bookingId: bookingPayments.bookingId, total: sql<string>`coalesce(sum(${bookingPayments.amount}), 0)::text` })
      .from(bookingPayments).where(inArray(bookingPayments.bookingId, guestRows.map((guest) => guest.id))).groupBy(bookingPayments.bookingId);
    const paidByBooking = new Map(paymentRows.map((payment) => [payment.bookingId, Number(payment.total)]));

    return guestRows.map((guest) => ({ sheet: "Sessions", key: `${session.id}:${guest.id}`, values: {
      session_id: session.id,
      session_code: session.code,
      booking_id: guest.id,
      booking_code: guest.code,
      start_at: session.startAt.toISOString(),
      end_at: session.endAt.toISOString(),
      city: session.city,
      location: session.location,
      scenario: session.scenario ?? "",
      room: session.room ?? "",
      guide: session.guide ?? "",
      customer_name: guest.name,
      customer_phone: guest.phone,
      player_count: guest.playerCount,
      booking_status: guest.status,
      npc_requested: guest.npc,
      costume_requested: guest.costume,
      deposit_total_vnd: paidByBooking.get(guest.id) ?? 0,
    } }));
  });
}

export type SheetBookingEdit = {
  sheet: "Bookings";
  key: string;
  values: { internal_note?: unknown; customer_phone?: unknown };
};

export async function applySheetBookingEdits(eventId: string, edits: SheetBookingEdit[]) {
  if (edits.length > 100) throw new Error("Too many Google Sheets row edits");
  const seen = new Set<string>();
  for (const edit of edits) {
    if (edit.sheet !== "Bookings" || !/^[0-9a-f-]{36}$/i.test(edit.key) || seen.has(edit.key)) throw new Error("Invalid Google Sheets booking edit");
    seen.add(edit.key);
    const keys = Object.keys(edit.values ?? {});
    if (!keys.length || keys.some((key) => key !== "internal_note" && key !== "customer_phone")) throw new Error("Invalid Google Sheets booking edit fields");
    if (Object.hasOwn(edit.values, "internal_note") && (typeof edit.values.internal_note !== "string" || edit.values.internal_note.length > 2000 || edit.values.internal_note.includes("\0"))) {
      throw new Error("Internal note must be plain text up to 2000 characters");
    }
    if (Object.hasOwn(edit.values, "customer_phone") && typeof edit.values.customer_phone !== "string") throw new Error("Invalid phone value");
  }

  return withService(async (tx) => {
    const [acceptedEvent] = await tx.insert(sheetSyncLogs).values({
      eventId,
      direction: "inbound",
      entity: "bookings",
      status: "applied",
      attempts: 1,
    }).onConflictDoNothing().returning({ id: sheetSyncLogs.id });
    const isNewEvent = Boolean(acceptedEvent);
    const canonical: Array<{ key: string; internal_note: string; customer_phone: string }> = [];
    for (const edit of edits) {
      const [booking] = await tx.select({ id: bookings.id, phone: bookings.phone, internalNote: bookings.internalNote })
        .from(bookings).where(eq(bookings.id, edit.key)).for("update");
      if (!booking) continue;
      const note = Object.hasOwn(edit.values, "internal_note") ? edit.values.internal_note as string : booking.internalNote;
      if (isNewEvent && note !== booking.internalNote) {
        await tx.update(bookings).set({ internalNote: note }).where(eq(bookings.id, booking.id));
        await tx.insert(auditLog).values({
          source: "sheet", tableName: "bookings", rowId: booking.id, action: "sheet_internal_note_edit",
          before: { internalNote: booking.internalNote }, after: { internalNote: note },
        });
        await enqueueSheetsSync(tx, "booking", booking.id);
      }
      // The website is authoritative for phone, booking state, and payments. A replayed event changes
      // nothing, so it must echo the note the database holds, not the stale value it carried.
      canonical.push({ key: booking.id, internal_note: isNewEvent ? note : booking.internalNote, customer_phone: booking.phone });
    }
    return canonical;
  });
}

