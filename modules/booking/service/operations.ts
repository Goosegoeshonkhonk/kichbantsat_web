import { randomBytes } from "node:crypto";
import { and, asc, eq, sql } from "drizzle-orm";
import { withService, type Db } from "@/db/client";
import { enqueue } from "@/modules/system";
import { enqueueSheetsSync } from "@/modules/exports";
import { staffCalendar, auditLog, bookingPayments, bookings, locations, rooms, scenarioLocations, scenarios, sessions, staff, staffRoles, slots } from "@/db/schema";
import { getSessionReadiness } from "../domain/session-readiness";
import { classifyAssignmentConflict } from "../domain/assignment-conflict";

async function readinessForSlot(tx: Db, slotId: string) {
  const [slot] = await tx.select({ id: slots.id, matchClosed:slots.matchClosed,matchNote:slots.matchNote, locationId: slots.locationId, partySize: slots.seatsHeld, scenarioConfirmed: slots.scenarioConfirmed, assignedStaffId: slots.assignedStaffId, roomId: slots.roomId, minimumPlayers: scenarios.playersMin })
    .from(slots).leftJoin(scenarios, eq(scenarios.id, slots.scenarioId)).where(eq(slots.id, slotId));
  if (!slot) return null;
  const [guide] = slot.assignedStaffId ? await tx.select({ id: staff.id }).from(staff).innerJoin(staffRoles, eq(staffRoles.staffId, staff.id))
    .where(and(eq(staff.id, slot.assignedStaffId), eq(staff.active, true), eq(staffRoles.role, "gm"), eq(staffRoles.locationId, slot.locationId))) : [];
  const bookingRows = await tx.select({ id: bookings.id, status: bookings.status, depositExempt: bookings.depositExempt, receivedAmount: sql<number>`coalesce(sum(${bookingPayments.amount}), 0)::int` })
    .from(bookings).leftJoin(bookingPayments, eq(bookingPayments.bookingId, bookings.id)).where(eq(bookings.slotId, slotId)).groupBy(bookings.id);
  const state = getSessionReadiness({ ...slot, bookings: bookingRows, hasAssignedGuide: Boolean(guide), hasRoom: Boolean(slot.roomId) });
  return { slot, bookings: bookingRows, ...state };
}

export async function getAdminSlotOperations(slotId: string) {
  return withService(async (tx) => {
    const [slot] = await tx.select({ id: slots.id, matchClosed: slots.matchClosed, matchNote: slots.matchNote, locationId: slots.locationId, locationName: locations.name, city: locations.city, startAt: slots.startAt, endAt: slots.endAt, seatsMax: slots.seatsMax, seatsHeld: slots.seatsHeld, roomId: slots.roomId, scenarioId: slots.scenarioId, scenarioConfirmed: slots.scenarioConfirmed, assignedStaffId: slots.assignedStaffId, groupChatUrl: slots.groupChatUrl, exported: sessions.id, sessionCode: sessions.code })
      .from(slots).innerJoin(locations, eq(locations.id, slots.locationId)).leftJoin(sessions, eq(sessions.slotId, slots.id)).where(eq(slots.id, slotId));
    if (!slot) return null;
    const supportedScenarios = await tx.select({ id: scenarios.id, name: scenarios.name, playersMin: scenarios.playersMin, durationMax: scenarios.durationMax })
      .from(scenarios).innerJoin(scenarioLocations, eq(scenarioLocations.scenarioId, scenarios.id)).where(and(eq(scenarios.status, "published"), eq(scenarioLocations.locationId, slot.locationId))).orderBy(asc(scenarios.name));
    const availableRooms = await tx.select({ id: rooms.id, name: rooms.name, capacity: rooms.capacity }).from(rooms).where(eq(rooms.locationId, slot.locationId)).orderBy(asc(rooms.name));
    const guides = await tx.select({ id: staff.id, name: staff.name }).from(staff).innerJoin(staffRoles, eq(staffRoles.staffId, staff.id))
      .where(and(eq(staff.active, true), eq(staffRoles.role, "gm"), eq(staffRoles.locationId, slot.locationId))).orderBy(asc(staff.name));
    const bookingRows = await tx.select({ isMatch:bookings.isMatch, firstTime:bookings.firstTime, requestedDmId:bookings.requestedDmId, id: bookings.id, code: bookings.code, name: bookings.name, phone: bookings.phone, contactChannel:bookings.contactChannel, playerCount: bookings.playerCount, status: bookings.status, depositExempt: bookings.depositExempt, npcRequested: bookings.npcRequested, costumeRequested: bookings.costumeRequested, receivedAmount: sql<number>`coalesce(sum(${bookingPayments.amount}), 0)::int` })
      .from(bookings).leftJoin(bookingPayments, eq(bookingPayments.bookingId, bookings.id)).where(eq(bookings.slotId, slotId)).groupBy(bookings.id).orderBy(asc(bookings.createdAt));
    const readiness = await readinessForSlot(tx, slotId);
    return { slot, scenarios: supportedScenarios, rooms: availableRooms, guides, bookings: bookingRows, readiness };
  });
}

export type SlotAssignmentResult = { ok: true } | { ok: false; reason: "invalid" | "exported" | "overlap" | "short_guide_gap_confirmation_required" };

export async function updateSlotAssignments(input: { slotId: string; scenarioId: string; guideId: string; roomId: string; confirmShortGuideGap?: boolean }, actorStaffId: string): Promise<SlotAssignmentResult> {
  return withService(async (tx) => {
    const [slot] = await tx.select({ id: slots.id, status:slots.status, locationId: slots.locationId, endAt: slots.endAt, startAt: slots.startAt, seatsMax: slots.seatsMax, assignedStaffId: slots.assignedStaffId, roomId: slots.roomId }).from(slots).where(eq(slots.id, input.slotId)).for("update");
    if (!slot || slot.status!=="open") return { ok: false, reason: "invalid" };
    const [exported] = await tx.select({ id: sessions.id }).from(sessions).where(eq(sessions.slotId, slot.id));
    if (exported) return { ok: false, reason: "exported" };
    const commitments = await tx.select({ scenarioId: bookings.scenarioId, dm: bookings.requestedDmId }).from(bookings)
      .where(and(eq(bookings.slotId, slot.id), sql`${bookings.status} <> 'cancelled'`));
    if (commitments.some(b => b.scenarioId !== input.scenarioId || (b.dm && b.dm !== input.guideId))) return { ok: false, reason: "invalid" };
    const [scenario] = await tx.select({ id: scenarios.id, durationMax: scenarios.durationMax }).from(scenarios).innerJoin(scenarioLocations, eq(scenarioLocations.scenarioId, scenarios.id))
      .where(and(eq(scenarios.id, input.scenarioId), eq(scenarios.status, "published"), eq(scenarioLocations.locationId, slot.locationId)));
    const [guide] = await tx.select({ id: staff.id }).from(staff).innerJoin(staffRoles, eq(staffRoles.staffId, staff.id))
      .where(and(eq(staff.id, input.guideId), eq(staff.active, true), eq(staffRoles.role, "gm"), eq(staffRoles.locationId, slot.locationId)));
    const [room] = await tx.select({ id: rooms.id, capacity: rooms.capacity }).from(rooms).where(and(eq(rooms.id, input.roomId), eq(rooms.locationId, slot.locationId)));
    if (!scenario || !guide || !room || room.capacity < slot.seatsMax || (slot.endAt.getTime() - slot.startAt.getTime()) / 60_000 < scenario.durationMax) return { ok: false, reason: "invalid" };

    // Serialize competing assignment writes for the same guide/room before querying conflicts.
    const resourceLocks = [...new Set([
      ...(slot.assignedStaffId ? [`guide:${slot.assignedStaffId}`] : []),
      ...(slot.roomId ? [`room:${slot.roomId}`] : []),
      `guide:${input.guideId}`,
      `room:${input.roomId}`,
    ])].sort();
    for (const resource of resourceLocks) await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${resource}, 0))`);

    const candidateEnd = new Date(slot.startAt.getTime() + scenario.durationMax * 60_000);
    const [duty] = await tx.select({id:staffCalendar.id}).from(staffCalendar).innerJoin(staffRoles,eq(staffCalendar.roleId,staffRoles.id))
      .where(and(eq(staffRoles.staffId,input.guideId),eq(staffCalendar.kind,"duty"),sql`exists (
        select 1 from jsonb_array_elements(${staffCalendar.windows}) as w
        where (${staffCalendar.day} + (w->>'from')::time) at time zone 'Asia/Ho_Chi_Minh' < ${candidateEnd.toISOString()}::timestamptz
        and (${staffCalendar.day} + (w->>'to')::time) at time zone 'Asia/Ho_Chi_Minh' > ${slot.startAt.toISOString()}::timestamptz
      )`)).limit(1);
    if(duty)return {ok:false,reason:"overlap"};
    const otherSlots = await tx.select({
      id: slots.id,
      startAt: slots.startAt,
      endAt: slots.endAt,
      assignedStaffId: slots.assignedStaffId,
      roomId: slots.roomId,
      durationMax: scenarios.durationMax,
    }).from(slots).leftJoin(scenarios, eq(scenarios.id, slots.scenarioId)).where(and(
      eq(slots.status, "open"),
      sql`${slots.id} <> ${slot.id}`,
      sql`(${slots.assignedStaffId} = ${input.guideId} or ${slots.roomId} = ${input.roomId})`,
    ));
    let hasShortGuideGap = false;
    for (const other of otherSlots) {
      const existingGuideEnd = other.durationMax ? new Date(other.startAt.getTime() + other.durationMax * 60_000) : other.endAt;
      const guideConflict = classifyAssignmentConflict(
        { guideId: input.guideId, roomId: null, startAt: slot.startAt, endAt: candidateEnd },
        { guideId: other.assignedStaffId, roomId: null, startAt: other.startAt, endAt: existingGuideEnd },
      );
      const roomConflict = classifyAssignmentConflict(
        { guideId: null, roomId: input.roomId, startAt: slot.startAt, endAt: slot.endAt },
        { guideId: null, roomId: other.roomId, startAt: other.startAt, endAt: other.endAt },
      );
      if (guideConflict === "overlap" || roomConflict === "overlap") return { ok: false, reason: "overlap" };
      if (guideConflict === "short_guide_gap") hasShortGuideGap = true;
    }
    if (hasShortGuideGap && !input.confirmShortGuideGap) return { ok: false, reason: "short_guide_gap_confirmation_required" };
    await tx.update(slots).set({ scenarioId: input.scenarioId, scenarioConfirmed: true, assignedStaffId: input.guideId, roomId: input.roomId }).where(eq(slots.id, input.slotId));
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "slots", rowId: slot.id, action: "assign_session", after: { scenarioId: input.scenarioId, guideId: input.guideId, roomId: input.roomId } });
    return { ok: true };
  });
}

export async function recordBookingDeposit(input: { bookingId: string; amount: number; method: "cash" | "transfer" | "other"; note: string }, actorStaffId: string) {
  return withService(async (tx) => {
    const [booking] = await tx.select({ id: bookings.id, slotId: bookings.slotId }).from(bookings).where(and(eq(bookings.id, input.bookingId), sql`${bookings.status} <> 'cancelled'`));
    if (!booking || !Number.isInteger(input.amount) || input.amount <= 0 || input.amount > 1_000_000_000 || input.note.length > 500) return false;
    // Use the same lock as exportSession so readiness cannot change between its check and export.
    const [lockedSlot] = await tx.select({ id: slots.id }).from(slots).where(eq(slots.id, booking.slotId)).for("update");
    if (!lockedSlot) return false;
    const [currentBooking] = await tx.select({ status: bookings.status }).from(bookings).where(eq(bookings.id, input.bookingId));
    if (!currentBooking || currentBooking.status === "cancelled") return false;
    const [exported] = await tx.select({ id: sessions.id }).from(sessions).where(eq(sessions.slotId, booking.slotId));
    if (exported) return false;
    await tx.insert(bookingPayments).values({ bookingId: input.bookingId, amount: input.amount, method: input.method, note: input.note, recordedBy: actorStaffId });
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "booking_payments", rowId: input.bookingId, action: "deposit_received", after: { amount: input.amount, method: input.method } });
    await enqueueSheetsSync(tx, "booking", input.bookingId);
    return true;
  });
}

export async function setBookingDepositExempt(bookingId: string, exempt: boolean, actorStaffId: string) {
  return withService(async (tx) => {
    const [booking] = await tx.select({ id: bookings.id, slotId: bookings.slotId }).from(bookings).where(eq(bookings.id, bookingId));
    if (!booking) return false;
    // Keep deposit exemption and the export readiness check in the same slot-level lock order.
    const [lockedSlot] = await tx.select({ id: slots.id }).from(slots).where(eq(slots.id, booking.slotId)).for("update");
    if (!lockedSlot) return false;
    const [exported] = await tx.select({ id: sessions.id }).from(sessions).where(eq(sessions.slotId, booking.slotId));
    if (exported) return false;
    const rows = await tx.update(bookings).set({ depositExempt: exempt }).where(and(eq(bookings.id, bookingId), sql`${bookings.status} <> 'cancelled'`)).returning({ id: bookings.id });
    if (rows[0]) {
      await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "bookings", rowId: bookingId, action: exempt ? "deposit_exempt" : "deposit_required", after: { depositExempt: exempt } });
      await enqueueSheetsSync(tx, "booking", bookingId);
    }
    return rows.length > 0;
  });
}

export async function updateSlotGroupChatUrl(slotId: string, value: string | null, actorStaffId: string) {
  const normalized = value?.trim() || null;
  if (normalized && normalized.length > 2000) return false;
  if (normalized) {
    try {
      const url = new URL(normalized);
      if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return false;
    } catch {
      return false;
    }
  }
  return withService(async (tx) => {
    const [slot] = await tx.select({ id: slots.id, groupChatUrl: slots.groupChatUrl }).from(slots).where(eq(slots.id, slotId)).for("update");
    if (!slot) return false;
    if (slot.groupChatUrl === normalized) return true;
    await tx.update(slots).set({ groupChatUrl: normalized }).where(eq(slots.id, slotId));
    await tx.insert(auditLog).values({
      actorStaffId,
      source: "portal",
      tableName: "slots",
      rowId: slotId,
      action: "set_group_chat_url",
      before: { groupChatUrl: slot.groupChatUrl },
      after: { groupChatUrl: normalized },
    });
    return true;
  });
}

export async function exportSession(slotId: string, actorStaffId: string) {
  return withService(async (tx) => {
    const [locked] = await tx.select({ id: slots.id }).from(slots).where(eq(slots.id, slotId)).for("update");
    if (!locked) return { ok: false as const, reason: "missing" as const };
    const readiness = await readinessForSlot(tx, slotId);
    if (!readiness?.ready) return { ok: false as const, reason: "conditions" as const };
    const existing = await tx.select({ code: sessions.code }).from(sessions).where(eq(sessions.slotId, slotId));
    if (existing[0]) return { ok: false as const, reason: "exists" as const };
    const code = `CA-${randomBytes(5).toString("hex").toUpperCase()}`;
    const [created] = await tx.insert(sessions).values({ slotId, code, exportedBy: actorStaffId }).returning({ id: sessions.id });
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "sessions", rowId: created.id, action: "export", after: { code } });
    await enqueueSheetsSync(tx, "session", created.id);
    await enqueue(tx, "notification.dispatch", { automationKey: "session_summary_t3h", targetType: "slot", targetId: slotId }, `session_exported_internal:${created.id}`);
    const activeBookings = await tx.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.slotId, slotId), sql`${bookings.status} <> 'cancelled'`));
    for (const booking of activeBookings) {
      await enqueue(tx, "notification.dispatch", { automationKey: "session_exported", targetType: "booking", targetId: booking.id }, `session_exported:${created.id}:${booking.id}`);
    }
    return { ok: true as const, code };
  });
}

export async function listMyExportedSessions(staffId: string) {
  return withService(async (tx) => tx.select({ code: sessions.code, startAt: slots.startAt, endAt: slots.endAt, locationName: locations.name, city: locations.city, groupChatUrl: slots.groupChatUrl, roomName: rooms.name, scenarioName: scenarios.name, bookingId: bookings.id, customerName: bookings.name, phoneLast4: sql<string>`right(${bookings.phone}, 4)`, playerCount: bookings.playerCount, npcRequested: bookings.npcRequested, costumeRequested: bookings.costumeRequested })
    .from(sessions).innerJoin(slots, eq(slots.id, sessions.slotId)).innerJoin(locations, eq(locations.id, slots.locationId)).innerJoin(scenarios, eq(scenarios.id, slots.scenarioId)).leftJoin(rooms, eq(rooms.id, slots.roomId)).innerJoin(bookings, and(eq(bookings.slotId, slots.id), sql`${bookings.status} <> 'cancelled'`))
    .innerJoin(staff,eq(staff.id,slots.assignedStaffId))
    .innerJoin(staffRoles,and(eq(staffRoles.staffId,staff.id),eq(staffRoles.role,"gm"),eq(staffRoles.locationId,slots.locationId)))
    .where(and(eq(staff.id,staffId),eq(staff.active,true),eq(locations.active,true),sql`${slots.endAt} <= now()`)).orderBy(sql`${slots.startAt} desc`).limit(100));
}
