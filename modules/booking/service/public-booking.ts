import { createHash, randomBytes } from "node:crypto";
import { and, asc, count, eq, gt, isNull, lte, or, sql } from "drizzle-orm";
import { withService } from "@/db/client";
import { enqueue } from "@/modules/system";
import { enqueueSheetsSync } from "@/modules/exports";
import { auditLog, bookingAccessTokens, bookingLookupLimits, bookingSubmitLimits, bookings, locations, rooms, scenarioLocations, scenarios, slotTemplates, slots } from "@/db/schema";
import type { PublicBookingInput } from "@/contracts/booking";
import { isDurationSupported, isPlayerCountSupported, parseVietnamLocalDateTime } from "../domain/validation";
import { BOOKING_SUBMIT_WINDOW_MINUTES, isBookingSubmitLimitExceeded } from "../domain/submit-rate-limit";

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
function makeCode() {
  const bytes = randomBytes(8);
  return `KBS-${Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("")}`;
}

export async function listPublicBookingOptions() {
  return withService(async (tx) => {
    const activeLocations = await tx.select({ id: locations.id, slug: locations.slug, city: locations.city, name: locations.name, npcAvailable: locations.npcAvailable, costumeAvailable: locations.costumeAvailable })
      .from(locations).where(eq(locations.active, true)).orderBy(locations.city, locations.name);
    const publishedScenarios = await tx.select({ id: scenarios.id, slug: scenarios.slug, name: scenarios.name, playersMin: scenarios.playersMin, playersMax: scenarios.playersMax, durationMin: scenarios.durationMin, durationMax: scenarios.durationMax })
      .from(scenarios).where(eq(scenarios.status, "published")).orderBy(scenarios.name);
    const scenarioLocationLinks = await tx.select({ scenarioId: scenarioLocations.scenarioId, locationId: scenarioLocations.locationId }).from(scenarioLocations);
    const upcomingSlots = await tx.select({ id: slots.id, locationId: slots.locationId, scenarioId: slots.scenarioId, startAt: slots.startAt, endAt: slots.endAt, seatsMax: slots.seatsMax, seatsHeld: slots.seatsHeld })
      .from(slots).innerJoin(locations, eq(locations.id, slots.locationId)).leftJoin(scenarios, eq(scenarios.id, slots.scenarioId))
      .where(and(eq(slots.status, "open"), eq(locations.active, true), gt(slots.startAt, sql`now()`), lte(slots.startAt, sql`now() + interval '14 days'`), sql`${slots.seatsHeld} < ${slots.seatsMax}`, or(isNull(slots.scenarioId), eq(scenarios.status, "published"))))
      .orderBy(slots.startAt);
    return { locations: activeLocations, scenarios: publishedScenarios, scenarioLocationLinks, slots: upcomingSlots };
  });
}

export async function listPublicLocationSchedule(locationSlug: string) {
  return withService(async (tx) => tx.select({ id: slots.id, startAt: slots.startAt, endAt: slots.endAt, seatsMax: slots.seatsMax, seatsHeld: slots.seatsHeld, scenarioName: scenarios.name, scenarioSlug: scenarios.slug })
    .from(slots).innerJoin(locations, eq(locations.id, slots.locationId)).leftJoin(scenarios, eq(scenarios.id, slots.scenarioId))
    .where(and(eq(locations.slug, locationSlug), eq(locations.active, true), eq(slots.status, "open"), gt(slots.startAt, sql`now()`), lte(slots.startAt, sql`now() + interval '14 days'`), sql`${slots.seatsHeld} < ${slots.seatsMax}`, or(isNull(slots.scenarioId), eq(scenarios.status, "published"))))
    .orderBy(asc(slots.startAt)));
}

export async function listAdminLocations() {
  return withService((tx) => tx.select({ id: locations.id, city: locations.city, name: locations.name }).from(locations).where(eq(locations.active, true)).orderBy(asc(locations.city), asc(locations.name)));
}

export async function listAdminSchedule(locationId?: string) {
  return withService(async (tx) => {
    const activeLocations = await tx.select({ id: locations.id, city: locations.city, name: locations.name }).from(locations).where(eq(locations.active, true)).orderBy(asc(locations.city), asc(locations.name));
    const selectedLocationId = activeLocations.some((location) => location.id === locationId) ? locationId : undefined;
    const activeRooms = await tx.select({ id: rooms.id, locationId: rooms.locationId, locationName: locations.name, city: locations.city, name: rooms.name, capacity: rooms.capacity }).from(rooms).innerJoin(locations, eq(locations.id, rooms.locationId)).orderBy(asc(locations.city), asc(locations.name), asc(rooms.name));
    const publishedScenarios = await tx.select({ id: scenarios.id, name: scenarios.name }).from(scenarios).where(eq(scenarios.status, "published")).orderBy(asc(scenarios.name));
    const templates = await tx.select({ id: slotTemplates.id, locationName: locations.name, city: locations.city, weekday: slotTemplates.weekday, startTime: slotTemplates.startTime, durationMinutes: slotTemplates.durationMinutes, seatsMax: slotTemplates.seatsMax, active: slotTemplates.active, roomName: rooms.name, scenarioName: scenarios.name })
      .from(slotTemplates).innerJoin(locations, eq(locations.id, slotTemplates.locationId)).leftJoin(rooms, eq(rooms.id, slotTemplates.roomId)).leftJoin(scenarios, eq(scenarios.id, slotTemplates.scenarioId))
      .where(selectedLocationId ? eq(slotTemplates.locationId, selectedLocationId) : undefined).orderBy(asc(locations.city), asc(locations.name), asc(slotTemplates.weekday), asc(slotTemplates.startTime));
    const upcoming = await tx.select({ id: slots.id, locationName: locations.name, city: locations.city, startAt: slots.startAt, endAt: slots.endAt, seatsMax: slots.seatsMax, seatsHeld: slots.seatsHeld, status: slots.status, scenarioName: scenarios.name })
      .from(slots).innerJoin(locations, eq(locations.id, slots.locationId)).leftJoin(scenarios, eq(scenarios.id, slots.scenarioId))
      .where(and(gt(slots.startAt, sql`now()`), lte(slots.startAt, sql`now() + interval '30 days'`), selectedLocationId ? eq(slots.locationId, selectedLocationId) : undefined)).orderBy(asc(slots.startAt));
    return { locations: activeLocations, rooms: activeRooms, scenarios: publishedScenarios, templates, slots: upcoming };
  });
}

export async function listBookingsNeedingContact(locationId?: string) {
  return withService(async (tx) => tx.select({ id: bookings.id, code: bookings.code, name: bookings.name, phone: bookings.phone, playerCount: bookings.playerCount, npcRequested: bookings.npcRequested, costumeRequested: bookings.costumeRequested, createdAt: bookings.createdAt, startAt: slots.startAt, locationName: locations.name, city: locations.city, scenarioName: scenarios.name })
    .from(bookings).innerJoin(slots, eq(slots.id, bookings.slotId)).innerJoin(locations, eq(locations.id, slots.locationId)).innerJoin(scenarios, eq(scenarios.id, bookings.scenarioId))
    .where(and(eq(bookings.status, "awaiting_contact"), locationId ? eq(slots.locationId, locationId) : undefined)).orderBy(asc(bookings.createdAt)).limit(100));
}

/** How many bookings wait for the shop to call: the portal navigation shows it next to "Cần xử lý". */
export async function countBookingsNeedingContact(locationId?: string): Promise<number> {
  return withService(async (tx) => {
    const [row] = await tx.select({ total: count() }).from(bookings).innerJoin(slots, eq(slots.id, bookings.slotId))
      .where(and(eq(bookings.status, "awaiting_contact"), locationId ? eq(slots.locationId, locationId) : undefined));
    return row?.total ?? 0;
  });
}

export async function resolveBookingContact(bookingId: string, actorStaffId: string, decision: "confirm" | "cancel") {
  return withService(async (tx) => {
    const [booking] = await tx.select({ slotId: bookings.slotId }).from(bookings).where(eq(bookings.id, bookingId));
    if (!booking) return false;
    // Serialize readiness-changing booking updates with exportSession on the parent slot.
    const [lockedSlot] = await tx.select({ id: slots.id }).from(slots).where(eq(slots.id, booking.slotId)).for("update");
    if (!lockedSlot) return false;

    if (decision === "confirm") {
      const rows = await tx.update(bookings).set({ status: "confirmed" }).where(and(eq(bookings.id, bookingId), eq(bookings.status, "awaiting_contact"))).returning({ id: bookings.id, code: bookings.code });
      if (rows[0]) {
        await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "bookings", rowId: bookingId, action: "confirm_contact", after: { status: "confirmed" } });
        await enqueue(tx, "notification.dispatch", { automationKey: "booking_confirmed", targetType: "booking", targetId: rows[0].id }, `booking_confirmed:${rows[0].id}`);
        await enqueueSheetsSync(tx, "booking", rows[0].id);
      }
      return rows.length > 0;
    }
    const rows = await tx.update(bookings).set({ status: "cancelled" }).where(and(eq(bookings.id, bookingId), eq(bookings.status, "awaiting_contact"))).returning({ id: bookings.id, slotId: bookings.slotId, playerCount: bookings.playerCount });
    if (!rows[0]) return false;
    await tx.update(slots).set({ seatsHeld: sql`greatest(0, ${slots.seatsHeld} - ${rows[0].playerCount})` }).where(eq(slots.id, rows[0].slotId));
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "bookings", rowId: bookingId, action: "cancel_contact", after: { status: "cancelled" } });
    await enqueueSheetsSync(tx, "booking", bookingId);
    return true;
  });
}

export type OpenSlotInput = { locationId: string; roomId: string | null; scenarioId: string | null; startAt: Date; endAt: Date; seatsMax: number };
export type OpenSlotResult = "created" | "invalid";

export async function openSlot(input: OpenSlotInput, actorStaffId: string): Promise<OpenSlotResult> {
  return withService(async (tx) => {
    const [location] = await tx.select({ id: locations.id }).from(locations).where(and(eq(locations.id, input.locationId), eq(locations.active, true)));
    if (!location || input.startAt <= new Date() || input.endAt <= input.startAt || input.seatsMax < 1 || input.seatsMax > 20) return "invalid";
    if (input.roomId) {
      const [room] = await tx.select({ id: rooms.id, capacity: rooms.capacity }).from(rooms).where(and(eq(rooms.id, input.roomId), eq(rooms.locationId, input.locationId)));
      if (!room || input.seatsMax > room.capacity) return "invalid";
    }
    if (input.scenarioId) {
      const [supported] = await tx.select({ scenarioId: scenarios.id, durationMax: scenarios.durationMax }).from(scenarios)
        .innerJoin(scenarioLocations, eq(scenarioLocations.scenarioId, scenarios.id))
        .where(and(eq(scenarios.id, input.scenarioId), eq(scenarios.status, "published"), eq(scenarioLocations.locationId, input.locationId)));
      if (!supported || !isDurationSupported((input.endAt.getTime() - input.startAt.getTime()) / 60_000, supported.durationMax)) return "invalid";
    }
    const [created] = await tx.insert(slots).values({ ...input, scenarioConfirmed: Boolean(input.scenarioId), status: "open" }).returning({ id: slots.id });
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "slots", rowId: created.id, action: "open" });
    return "created";
  });
}

export type WeeklyTemplateInput = { locationId: string; roomId: string | null; scenarioId: string | null; weekday: number; startTime: string; durationMinutes: number; seatsMax: number };

export async function createWeeklyTemplate(input: WeeklyTemplateInput, actorStaffId: string) {
  return withService(async (tx) => {
    const [location] = await tx.select({ id: locations.id }).from(locations).where(and(eq(locations.id, input.locationId), eq(locations.active, true)));
    if (!location || input.weekday < 0 || input.weekday > 6 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.startTime) || input.durationMinutes < 30 || input.durationMinutes > 480 || input.seatsMax < 1 || input.seatsMax > 20) return false;
    if (input.roomId) {
      const [room] = await tx.select({ id: rooms.id, capacity: rooms.capacity }).from(rooms).where(and(eq(rooms.id, input.roomId), eq(rooms.locationId, input.locationId)));
      if (!room || input.seatsMax > room.capacity) return false;
    }
    if (input.scenarioId) {
      const [supported] = await tx.select({ id: scenarios.id, durationMax: scenarios.durationMax }).from(scenarios)
        .innerJoin(scenarioLocations, eq(scenarioLocations.scenarioId, scenarios.id))
        .where(and(eq(scenarios.id, input.scenarioId), eq(scenarios.status, "published"), eq(scenarioLocations.locationId, input.locationId)));
      if (!supported || input.durationMinutes < supported.durationMax) return false;
    }
    const [created] = await tx.insert(slotTemplates).values(input).returning({ id: slotTemplates.id });
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "slot_templates", rowId: created.id, action: "create" });
    return true;
  });
}

/** Idempotently materializes 28 days of active weekly templates in Vietnam local time. */
export async function generateUpcomingSlots(actorStaffId?: string) {
  return withService(async (tx) => {
    const templates = await tx.select({ id: slotTemplates.id, locationId: slotTemplates.locationId, roomId: slotTemplates.roomId, scenarioId: slotTemplates.scenarioId, weekday: slotTemplates.weekday, startTime: slotTemplates.startTime, durationMinutes: slotTemplates.durationMinutes, seatsMax: slotTemplates.seatsMax })
      .from(slotTemplates).innerJoin(locations, eq(locations.id, slotTemplates.locationId))
      .where(and(eq(slotTemplates.active, true), eq(locations.active, true)));
    const now = new Date();
    const localNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const cursor = new Date(Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate()));
    let generated = 0;
    for (let offset = 0; offset < 28; offset += 1) {
      const day = new Date(cursor.getTime() + offset * 24 * 60 * 60 * 1000);
      const weekday = day.getUTCDay();
      const date = `${day.getUTCFullYear()}-${String(day.getUTCMonth() + 1).padStart(2, "0")}-${String(day.getUTCDate()).padStart(2, "0")}`;
      for (const template of templates) {
        if (template.weekday !== weekday) continue;
        const startAt = parseVietnamLocalDateTime(`${date}T${template.startTime}`);
        if (!startAt || startAt <= now) continue;
        const endAt = new Date(startAt.getTime() + template.durationMinutes * 60_000);
        const rows = await tx.insert(slots).values({ locationId: template.locationId, roomId: template.roomId, scenarioId: template.scenarioId, scenarioConfirmed: Boolean(template.scenarioId), templateId: template.id, startAt, endAt, seatsMax: template.seatsMax, status: "open" }).onConflictDoNothing().returning({ id: slots.id });
        generated += rows.length;
      }
    }
    if (actorStaffId && generated) await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "slots", action: "generate", after: { generated, horizonDays: 28 } });
    return generated;
  });
}

export async function setSlotTemplateActive(templateId: string, active: boolean, actorStaffId: string) {
  return withService(async (tx) => {
    const rows = await tx.update(slotTemplates).set({ active }).where(eq(slotTemplates.id, templateId)).returning({ id: slotTemplates.id });
    if (rows[0]) await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "slot_templates", rowId: templateId, action: active ? "activate" : "deactivate" });
    return rows.length > 0;
  });
}

export async function closeOpenSlot(slotId: string, actorStaffId: string) {
  return withService(async (tx) => {
    const rows = await tx.update(slots).set({ status: "closed" })
      .where(and(eq(slots.id, slotId), eq(slots.status, "open"), gt(slots.startAt, sql`now()`)))
      .returning({ id: slots.id });
    if (rows[0]) await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "slots", rowId: slotId, action: "close" });
    return rows.length > 0;
  });
}

export type CreatePublicBookingResult = { ok: true; code: string; token: string } | { ok: false; reason: "invalid" | "unavailable" | "full" | "rate_limited" };

export async function createPublicBooking(input: PublicBookingInput, clientKey: string): Promise<CreatePublicBookingResult> {
  return withService(async (tx) => {
    const [limit] = await tx.insert(bookingSubmitLimits).values({ key: clientKey, attempts: 1 })
      .onConflictDoUpdate({
        target: bookingSubmitLimits.key,
        set: {
          attempts: sql`case when ${bookingSubmitLimits.windowStart} < now() - (${BOOKING_SUBMIT_WINDOW_MINUTES} * interval '1 minute') then 1 else ${bookingSubmitLimits.attempts} + 1 end`,
          windowStart: sql`case when ${bookingSubmitLimits.windowStart} < now() - (${BOOKING_SUBMIT_WINDOW_MINUTES} * interval '1 minute') then now() else ${bookingSubmitLimits.windowStart} end`,
        },
      }).returning({ attempts: bookingSubmitLimits.attempts });
    if (isBookingSubmitLimitExceeded(limit.attempts)) return { ok: false, reason: "rate_limited" };

    const [location] = await tx.select({ id: locations.id, active: locations.active, npcAvailable: locations.npcAvailable, costumeAvailable: locations.costumeAvailable })
      .from(locations).where(eq(locations.id, input.locationId));
    const [scenario] = await tx.select({ id: scenarios.id, playersMin: scenarios.playersMin, playersMax: scenarios.playersMax, durationMax: scenarios.durationMax, status: scenarios.status })
      .from(scenarios).where(eq(scenarios.id, input.scenarioId));
    if (!location?.active || !scenario || scenario.status !== "published") return { ok: false, reason: "unavailable" };
    if (!isPlayerCountSupported(input.playerCount, scenario.playersMin, scenario.playersMax)) return { ok: false, reason: "invalid" };
    if ((input.npcRequested && !location.npcAvailable) || (input.costumeRequested && !location.costumeAvailable)) return { ok: false, reason: "invalid" };

    const [compatible] = await tx.select({ scenarioId: scenarioLocations.scenarioId }).from(scenarioLocations)
      .where(and(eq(scenarioLocations.locationId, location.id), eq(scenarioLocations.scenarioId, scenario.id)));
    if (!compatible) return { ok: false, reason: "unavailable" };

    // Conditional UPDATE is the capacity lock: concurrent requests for the last seat cannot both win.
    const reserved = await tx.update(slots)
      .set({ seatsHeld: sql`${slots.seatsHeld} + ${input.playerCount}`, scenarioId: scenario.id })
      .where(and(eq(slots.id, input.slotId), eq(slots.locationId, location.id), eq(slots.status, "open"), gt(slots.startAt, sql`now()`), lte(slots.startAt, sql`now() + interval '14 days'`), or(isNull(slots.scenarioId), eq(slots.scenarioId, scenario.id)), sql`${slots.endAt} - ${slots.startAt} >= ${scenario.durationMax} * interval '1 minute'`, sql`${slots.seatsHeld} + ${input.playerCount} <= ${slots.seatsMax}`))
      .returning({ id: slots.id });
    if (!reserved.length) return { ok: false, reason: "full" };

    const code = makeCode();
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const [booking] = await tx.insert(bookings).values({
      code, slotId: input.slotId, scenarioId: scenario.id, name: input.name, phone: input.phone,
      playerCount: input.playerCount, npcRequested: input.npcRequested, costumeRequested: input.costumeRequested,
      status: "awaiting_contact", consentAt: new Date(), consentTextVersion: "booking-consent-v1",
    }).returning({ id: bookings.id });
    await tx.insert(bookingAccessTokens).values({ bookingId: booking.id, tokenHash, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) });
    await enqueueSheetsSync(tx, "booking", booking.id);
    await enqueue(tx, "notification.dispatch", { automationKey: "booking_received", targetType: "booking", targetId: booking.id }, `booking_received:${booking.id}`);
    return { ok: true, code, token };
  });
}

export async function getPublicBookingRecap(code: string, token: string) {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  return withService(async (tx) => {
    const [booking] = await tx.select({ code: bookings.code, name: bookings.name, playerCount: bookings.playerCount, status: bookings.status, npcRequested: bookings.npcRequested, costumeRequested: bookings.costumeRequested, scenarioName: scenarios.name, locationName: locations.name, city: locations.city, startAt: slots.startAt })
      .from(bookings).innerJoin(slots, eq(slots.id, bookings.slotId)).innerJoin(locations, eq(locations.id, slots.locationId)).innerJoin(scenarios, eq(scenarios.id, bookings.scenarioId)).innerJoin(bookingAccessTokens, eq(bookingAccessTokens.bookingId, bookings.id))
      .where(and(eq(bookings.code, code), eq(bookingAccessTokens.tokenHash, tokenHash), gt(bookingAccessTokens.expiresAt, sql`now()`)));
    return booking ?? null;
  });
}

export async function issueBookingAccessToken(code: string, phone: string, clientKey: string) {
  return withService(async (tx) => {
    const now = new Date();
    const [limit] = await tx.insert(bookingLookupLimits).values({ key: clientKey, attempts: 1, windowStart: now })
      .onConflictDoUpdate({
        target: bookingLookupLimits.key,
        set: {
          attempts: sql`case when ${bookingLookupLimits.windowStart} < now() - interval '15 minutes' then 1 else ${bookingLookupLimits.attempts} + 1 end`,
          windowStart: sql`case when ${bookingLookupLimits.windowStart} < now() - interval '15 minutes' then now() else ${bookingLookupLimits.windowStart} end`,
        },
      }).returning({ attempts: bookingLookupLimits.attempts });
    if (limit.attempts > 5) return null;

    const [booking] = await tx.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.code, code), eq(bookings.phone, phone)));
    if (!booking) return null;
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await tx.insert(bookingAccessTokens).values({ bookingId: booking.id, tokenHash, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) });
    return token;
  });
}

export async function pruneBookingLookupLimits() {
  return withService(async (tx) => {
    const rows = await tx.delete(bookingLookupLimits).where(sql`${bookingLookupLimits.windowStart} < now() - interval '24 hours'`).returning({ key: bookingLookupLimits.key });
    await tx.delete(bookingSubmitLimits).where(sql`${bookingSubmitLimits.windowStart} < now() - interval '24 hours'`);
    await tx.delete(bookingAccessTokens).where(sql`${bookingAccessTokens.expiresAt} < now()`);
    return rows.length;
  });
}
