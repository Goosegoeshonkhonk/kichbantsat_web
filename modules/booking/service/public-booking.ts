import { createHash, randomBytes } from "node:crypto";
import { and, asc, count, eq, gt, isNull, lte, or, sql } from "drizzle-orm";
import { type Db, withService } from "@/db/client";
import { enqueue } from "@/modules/system";
import { enqueueSheetsSync } from "@/modules/exports";
import { guidesQuery } from "./community";
import { bookingPayments, staff, staffRoles, sessions, dmProfiles, auditLog, bookingAccessTokens, bookingLookupLimits, bookingSubmitLimits, bookings, locations, messengerReferralLinks, rooms, scenarioLocations, scenarios, siteSettings, slotTemplates, slots } from "@/db/schema";
import type { PublicBookingInput } from "@/contracts/booking";
import { isDurationSupported, isPlayerCountSupported, parseVietnamLocalDateTime } from "../domain/validation";
import { BOOKING_SUBMIT_WINDOW_MINUTES, isBookingSubmitLimitExceeded } from "../domain/submit-rate-limit";
import { createMessengerReferralToken, createMessengerReferralUrl, isMessengerReferralReady } from "@/modules/notifications";

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
function makeCode() {
  const bytes = randomBytes(8);
  return `KBS-${Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("")}`;
}

const notExported = sql`not exists (select 1 from ${sessions} where ${sessions.slotId} = ${slots.id})`;
// Use the same guide lock as staff scheduling. Reject conflicting imported assignments too.
async function guideConflict(tx: Db, slotId: string, staffId: string, duration: number) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"guide:" + staffId}, 0))`);
  const [conflict] = await tx.execute(sql`
    select 1 from slots target
    join slots other on other.assigned_staff_id = target.assigned_staff_id
      and other.id <> target.id and other.status = 'open'
    left join scenarios story on story.id = other.scenario_id
    where target.id = ${slotId}
      and target.start_at < coalesce(other.start_at + story.duration_max * interval '1 minute', other.end_at)
      and other.start_at < target.start_at + ${duration} * interval '1 minute'
    limit 1`);
  return Boolean(conflict);
}

const queued = sql<number>`(select coalesce(sum(${bookings.playerCount}),0)::int from ${bookings} where ${bookings.slotId}=${slots.id} and ${bookings.isMatch} and ${bookings.status}='awaiting_contact')`;
const recruiting = sql<boolean>`exists (select 1 from ${bookings} where ${bookings.slotId} = ${slots.id} and ${bookings.isMatch} and ${bookings.status} <> 'cancelled')`;
const beforeDeadline = sql<boolean>`not ${slots.matchClosed} and ${slots.startAt} > clock_timestamp() + interval '30 minutes'`;

export async function listPublicBookingOptions() {
  return withService(async (tx) => {
    const activeLocations = await tx.select({ id: locations.id, slug: locations.slug, city: locations.city, name: locations.name, npcAvailable: locations.npcAvailable, costumeAvailable: locations.costumeAvailable })
      .from(locations).where(eq(locations.active, true)).orderBy(locations.city, locations.name);
    const publishedScenarios = await tx.select({ id: scenarios.id, slug: scenarios.slug, name: scenarios.name, playersMin: scenarios.playersMin, playersMax: scenarios.playersMax, durationMin: scenarios.durationMin, durationMax: scenarios.durationMax, coverUrl: scenarios.coverUrl, priceDay: scenarios.priceDay, priceNight: scenarios.priceNight })
      .from(scenarios).where(eq(scenarios.status, "published")).orderBy(scenarios.name);
    const scenarioLocationLinks = await tx.select({ scenarioId: scenarioLocations.scenarioId, locationId: scenarioLocations.locationId }).from(scenarioLocations)
      .innerJoin(scenarios,eq(scenarios.id,scenarioLocations.scenarioId)).innerJoin(locations,eq(locations.id,scenarioLocations.locationId))
      .where(and(eq(scenarios.status,"published"),eq(locations.active,true)));
    const guides = await guidesQuery(tx);
    const upcomingSlots = await tx.select({ staffId:slots.assignedStaffId, isMatch: recruiting, matchNote:slots.matchNote, waiting:queued, acceptsMatch: beforeDeadline, id: slots.id, locationId: slots.locationId, scenarioId: slots.scenarioId, startAt: slots.startAt, endAt: slots.endAt, seatsMax: slots.seatsMax, seatsHeld: slots.seatsHeld })
      .from(slots).innerJoin(locations, eq(locations.id, slots.locationId)).leftJoin(scenarios, eq(scenarios.id, slots.scenarioId))
      .where(and(notExported, eq(slots.status, "open"), eq(locations.active, true), gt(slots.startAt, sql`now()`), lte(slots.startAt, sql`now() + interval '14 days'`), sql`(${recruiting} or ${slots.seatsHeld} < least(${slots.seatsMax},${scenarios.playersMax}))`, or(isNull(slots.scenarioId), eq(scenarios.status, "published"))))
      .orderBy(slots.startAt);
    return { locations: activeLocations, scenarios: publishedScenarios, scenarioLocationLinks, slots: upcomingSlots.map(({staffId,...slot}) => ({
      ...slot, guides: staffId ? guides.filter(g => g.staffId === staffId && g.locationId === slot.locationId && (!slot.scenarioId || g.scenarioId === slot.scenarioId))
        .map(g => ({ id:g.id, alias:g.alias, scenarioId:g.scenarioId })) : [],
    })) };
  });
}

export async function listPublicLocationSchedule(locationSlug: string) {
  return withService(async (tx) => tx.select({ isMatch: recruiting, matchNote:slots.matchNote, waiting:queued, id: slots.id, startAt: slots.startAt, endAt: slots.endAt, seatsMax: sql<number>`least(${slots.seatsMax},${scenarios.playersMax})`, seatsHeld: slots.seatsHeld, scenarioName: scenarios.name, scenarioSlug: scenarios.slug, scenarioPlayersMin: scenarios.playersMin })
    .from(slots).innerJoin(locations, eq(locations.id, slots.locationId)).leftJoin(scenarios, eq(scenarios.id, slots.scenarioId))
    .where(and(notExported, sql`(not ${recruiting} or ${beforeDeadline})`,eq(locations.slug, locationSlug), eq(locations.active, true), eq(slots.status, "open"), gt(slots.startAt, sql`now()`), lte(slots.startAt, sql`now() + interval '14 days'`), sql`(${recruiting} or ${slots.seatsHeld} < least(${slots.seatsMax},${scenarios.playersMax}))`, or(isNull(slots.scenarioId), eq(scenarios.status, "published"))))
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
  return withService(async (tx) => tx.select({ isMatch:bookings.isMatch, firstTime:bookings.firstTime, dm:dmProfiles.alias, slotId:slots.id, held:slots.seatsHeld, minimum:scenarios.playersMin, id: bookings.id, code: bookings.code, name: bookings.name, phone: bookings.phone, contactChannel:bookings.contactChannel, playerCount: bookings.playerCount, npcRequested: bookings.npcRequested, costumeRequested: bookings.costumeRequested, createdAt: bookings.createdAt, startAt: slots.startAt, locationName: locations.name, city: locations.city, scenarioName: scenarios.name })
    .from(bookings).leftJoin(dmProfiles,eq(dmProfiles.staffId,bookings.requestedDmId)).innerJoin(slots, eq(slots.id, bookings.slotId)).innerJoin(locations, eq(locations.id, slots.locationId)).innerJoin(scenarios, eq(scenarios.id, bookings.scenarioId))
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

export async function resolveBookingContact(bookingId: string, actorStaffId: string, decision: "confirm" | "cancel", dutyOnly = false) {
  return withService(async (tx) => {
    const [booking] = await tx.select({ version: bookings.consentTextVersion, slotId: bookings.slotId, isMatch: bookings.isMatch, scenarioId: bookings.scenarioId, dm:bookings.requestedDmId }).from(bookings).where(eq(bookings.id, bookingId));
    if (!booking) return false;
    const trial = booking.version.startsWith("demo-v2:");
    // Serialize readiness-changing booking updates with exportSession on the parent slot.
    const [lockedSlot] = await tx.select({ id: slots.id, held: slots.seatsHeld, status: slots.status, guide:slots.assignedStaffId, locationId:slots.locationId }).from(slots).where(eq(slots.id, booking.slotId)).for("update");
    if (!lockedSlot) return false;
    if (dutyOnly) {
      const [scope] = await tx.select({id:staffRoles.id}).from(staffRoles)
        .innerJoin(staff,eq(staff.id,staffRoles.staffId)).innerJoin(locations,eq(locations.id,staffRoles.locationId))
        .where(and(eq(staff.id,actorStaffId),eq(staff.active,true),eq(staffRoles.role,"page_duty"),
          eq(locations.id,lockedSlot.locationId),eq(locations.active,true))).for("share");
      if (!scope || lockedSlot.status !== "open") return false;
    }

    if (decision === "confirm") {
      if (lockedSlot.status !== "open") return false;
      if(booking.dm){
        const approved=await guidesQuery(tx);
        const [story] = await tx.select({duration:scenarios.durationMax}).from(scenarios).where(eq(scenarios.id,booking.scenarioId));
        if (!story || await guideConflict(tx, booking.slotId, booking.dm, story.duration)) return false;
        if(lockedSlot.guide!==booking.dm||!approved.some(g=>g.staffId===booking.dm&&g.scenarioId===booking.scenarioId&&g.locationId===lockedSlot.locationId)) return false;
      }
      const rows = await tx.update(bookings).set({ status: "confirmed" }).where(and(eq(bookings.id, bookingId), eq(bookings.status, "awaiting_contact"))).returning({ id: bookings.id, code: bookings.code });
      if (rows[0]) {
        await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "bookings", rowId: bookingId, action: "confirm_contact", after: { status: "confirmed" } });
        if (trial) return true;
        await enqueue(tx, "notification.dispatch", { automationKey: "booking_confirmed", targetType: "booking", targetId: rows[0].id }, `booking_confirmed:${rows[0].id}`);
        await enqueueSheetsSync(tx, "booking", rows[0].id);
      }
      return rows.length > 0;
    }
    const rows = await tx.update(bookings).set({ status: "cancelled" }).where(and(eq(bookings.id, bookingId), eq(bookings.status, "awaiting_contact"))).returning({ id: bookings.id, slotId: bookings.slotId, playerCount: bookings.playerCount });
    if (!rows[0]) return false;
    await tx.update(slots).set({ seatsHeld: sql`greatest(0, ${slots.seatsHeld} - ${rows[0].playerCount})` }).where(eq(slots.id, rows[0].slotId));
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: "bookings", rowId: bookingId, action: "cancel_contact", after: { status: "cancelled" } });
    if (trial) await releaseDemoScenario(tx, booking.slotId);
    else await enqueueSheetsSync(tx, "booking", bookingId);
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

export type CreatePublicBookingResult = { ok: true; code: string; token: string; messengerUrl?: string } | { ok: false; reason: "invalid" | "unavailable" | "full" | "rate_limited" };

/** Queues the message that tells the staff a guest is waiting to be contacted. */
const alertStaff = (tx: Db, bookingId: string) =>
  enqueue(tx, "notification.dispatch", { automationKey: "booking_new", targetType: "booking", targetId: bookingId }, `booking_new:${bookingId}`);

export async function createPublicBooking(input: PublicBookingInput, clientKey: string, demoKey?: string): Promise<CreatePublicBookingResult> {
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

    const demoToken = demoKey && createHash("sha256").update("demo-receipt:"+demoKey).digest("base64url");
    if (demoToken) {
      const digest = createHash("sha256").update(demoToken).digest("hex");
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${digest},0))`);
      const [prior] = await tx.select({code: bookings.code}).from(bookingAccessTokens)
        .innerJoin(bookings, eq(bookings.id, bookingAccessTokens.bookingId))
        .where(and(eq(bookingAccessTokens.tokenHash,digest),gt(bookingAccessTokens.expiresAt,sql`now()`)));
      if (prior) return {ok:true, code:prior.code, token:demoToken};
    }
    const [location] = await tx.select({ id: locations.id, slug: locations.slug, active: locations.active, npcAvailable: locations.npcAvailable, costumeAvailable: locations.costumeAvailable })
      .from(locations).where(eq(locations.id, input.locationId));
    const [scenario] = await tx.select({ id: scenarios.id, playersMin: scenarios.playersMin, playersMax: scenarios.playersMax, durationMax: scenarios.durationMax, status: scenarios.status })
      .from(scenarios).where(eq(scenarios.id, input.scenarioId));
    if (!location?.active || (demoKey && !location.slug.startsWith("demo-")) || !scenario || scenario.status !== "published") return { ok: false, reason: "unavailable" };
    if (!isPlayerCountSupported(input.playerCount, input.mode ? 1 : scenario.playersMin, scenario.playersMax)) return { ok: false, reason: "invalid" };
    if ((input.npcRequested && !location.npcAvailable) || (input.costumeRequested && !location.costumeAvailable)) return { ok: false, reason: "invalid" };

    const [compatible] = await tx.select({ scenarioId: scenarioLocations.scenarioId }).from(scenarioLocations)
      .where(and(eq(scenarioLocations.locationId, location.id), eq(scenarioLocations.scenarioId, scenario.id)));
    if (!compatible) return { ok: false, reason: "unavailable" };

    // Lock the parent before checking membership, assignments and available capacity.
    const [slot] = await tx.select({ original: slots.scenarioId, held: slots.seatsHeld, max: slots.seatsMax, staffId: slots.assignedStaffId, acceptsMatch: beforeDeadline })
      .from(slots).where(eq(slots.id,input.slotId)).for("update");
    if (!slot) return {ok:false,reason:"unavailable"};
    const [exported] = await tx.select({id:sessions.id}).from(sessions).where(eq(sessions.slotId,input.slotId));
    if (exported) return {ok:false,reason:"unavailable"};
    const members = await tx.select({ version:bookings.consentTextVersion, match:bookings.isMatch, phone: bookings.phone }).from(bookings)
      .where(and(eq(bookings.slotId,input.slotId),sql`${bookings.status} <> 'cancelled'`));
    if (members.some(m => m.version.startsWith("demo-v2:") !== Boolean(demoKey))) return {ok:false,reason:"unavailable"};
    const matching = members.some(m => m.match);
    const capacity = Math.min(slot.max,scenario.playersMax);
    if ((input.mode === "join") !== matching || input.playerCount + slot.held > capacity ||
        members.some(m => m.phone === input.phone) || (input.mode && (!slot.acceptsMatch || capacity < scenario.playersMin)) ||
        (input.mode === "open" && (slot.held !== 0 || input.playerCount >= capacity))) return {ok:false,reason:"full"};
    if(input.mode==="join" && (!slot.original || slot.original!==scenario.id || input.dm || input.firstTime || input.costumeRequested || input.npcRequested)) return {ok:false,reason:"invalid"};
    if (input.dm) {
      if (!slot.staffId || await guideConflict(tx,input.slotId,slot.staffId,scenario.durationMax)) return {ok:false,reason:"unavailable"};
      const guides = await guidesQuery(tx,input.dm);
      if (!guides.some(g => g.staffId === slot.staffId && g.locationId === location.id && g.scenarioId === scenario.id))
        return {ok:false,reason:"unavailable"};
    }

    // Conditional UPDATE is the capacity lock: concurrent requests for the last seat cannot both win.
    const reserved = await tx.update(slots)
      .set({ seatsHeld: sql`${slots.seatsHeld} + ${input.playerCount}`, scenarioId: scenario.id })
      .where(and(eq(slots.id, input.slotId), eq(slots.locationId, location.id), eq(slots.status, "open"),
        // A wait for the row lock can cross the cutoff. now() is frozen at transaction start.
        input.mode ? beforeDeadline : gt(slots.startAt, sql`clock_timestamp()`),
        lte(slots.startAt, sql`now() + interval '14 days'`), or(isNull(slots.scenarioId), eq(slots.scenarioId, scenario.id)), sql`${slots.endAt} - ${slots.startAt} >= ${scenario.durationMax} * interval '1 minute'`, sql`${slots.seatsHeld} + ${input.playerCount} <= ${slots.seatsMax}`))
      .returning({ id: slots.id });
    if (!reserved.length) return { ok: false, reason: "full" };

    const code = makeCode();
    const token = demoToken || randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const [settings] = await tx.select({ messengerUrl: siteSettings.messengerUrl }).from(siteSettings).where(eq(siteSettings.id, 1));
    const messengerReferral = createMessengerReferralToken();
    const messengerUrl = !demoKey && isMessengerReferralReady()
      ? createMessengerReferralUrl(settings?.messengerUrl, messengerReferral.token)
      : null;
    const [booking] = await tx.insert(bookings).values({
      isMatch: !!input.mode, firstTime: input.firstTime ?? false, requestedDmId: input.dm ? slot.staffId : null,
      code, slotId: input.slotId, scenarioId: scenario.id, name: input.name, phone: input.phone, contactChannel:input.contactChannel??"phone",
      playerCount: input.playerCount, npcRequested: input.npcRequested, costumeRequested: input.costumeRequested,
      status: "awaiting_contact", consentAt: new Date(), consentTextVersion: demoKey ? (slot.original ? "demo-v2:assigned" : "demo-v2:flex") : "booking-consent-v1",
    }).returning({ id: bookings.id });
    await tx.insert(bookingAccessTokens).values({ bookingId: booking.id, tokenHash, canManageMatch:input.mode==="open", expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) });
    if (demoKey) return {ok:true,code,token};
    if (messengerUrl) {
      await tx.insert(messengerReferralLinks).values({
        bookingId: booking.id,
        tokenHash: messengerReferral.tokenHash,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });
    }
    await enqueueSheetsSync(tx, "booking", booking.id);
    await enqueue(tx, "notification.dispatch", { automationKey: "booking_received", targetType: "booking", targetId: booking.id }, `booking_received:${booking.id}`);
    await alertStaff(tx, booking.id);
    return { ok: true, code, token, messengerUrl: messengerUrl ?? undefined };
  });
}

export async function getPublicBookingRecap(code: string, token: string) {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  return withService(async (tx) => {
    const [booking] = await tx.select({ canManage:bookingAccessTokens.canManageMatch, remaining:sql<number>`least(${slots.seatsMax},${scenarios.playersMax})-${slots.seatsHeld}`, acceptsMatch:beforeDeadline, held:slots.seatsHeld, waiting:queued, trial: sql<boolean>`${bookings.consentTextVersion} like 'demo-v2:%'`, isMatch: bookings.isMatch, dm: dmProfiles.alias, code: bookings.code, name: bookings.name, playerCount: bookings.playerCount, status: bookings.status, npcRequested: bookings.npcRequested, costumeRequested: bookings.costumeRequested, scenarioName: scenarios.name, locationName: locations.name, city: locations.city, startAt: slots.startAt })
      .from(bookings).leftJoin(dmProfiles,and(eq(dmProfiles.staffId,bookings.requestedDmId),eq(dmProfiles.published,true))).innerJoin(slots, eq(slots.id, bookings.slotId)).innerJoin(locations, eq(locations.id, slots.locationId)).innerJoin(scenarios, eq(scenarios.id, bookings.scenarioId)).innerJoin(bookingAccessTokens, eq(bookingAccessTokens.bookingId, bookings.id))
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

    const [booking] = await tx.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.code, code), eq(bookings.phone, phone), sql`${bookings.consentTextVersion} not like 'demo-v2:%'`));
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
    await tx.delete(messengerReferralLinks).where(sql`${messengerReferralLinks.expiresAt} < now()`);
    return rows.length;
  });
}

async function releaseDemoScenario(tx: Db, slotId: string) {
  await tx.execute(sql`update slots s set scenario_id=null
    where s.id=${slotId} and s.seats_held=0 and not s.scenario_confirmed and s.status='open'
    and not exists(select 1 from sessions where slot_id=s.id)
    and exists(select 1 from bookings where slot_id=s.id and scenario_id=s.scenario_id
      and consent_text_version='demo-v2:flex' and status='cancelled')
    and not exists(select 1 from bookings where slot_id=s.id and status<>'cancelled')`);
}

export async function cancelDemoBooking(code:string, token:string) {
  const digest = createHash("sha256").update(token).digest("hex");
  return withService(async tx=>{
    const [row] = await tx.select({id:bookings.id, slot:bookings.slotId, count:bookings.playerCount})
      .from(bookings).innerJoin(bookingAccessTokens,eq(bookingAccessTokens.bookingId,bookings.id))
      .where(and(eq(bookings.code,code),eq(bookingAccessTokens.tokenHash,digest),
        gt(bookingAccessTokens.expiresAt,sql`now()`),sql`${bookings.consentTextVersion} like 'demo-v2:%'`));
    if (!row) return false;
    await tx.select({id:slots.id}).from(slots).where(eq(slots.id,row.slot)).for("update");
    const changed = await tx.update(bookings).set({status:"cancelled"})
      .where(and(eq(bookings.id,row.id),eq(bookings.status,"awaiting_contact"))).returning({id:bookings.id});
    if (!changed.length) return false;
    await tx.update(slots).set({seatsHeld:sql`${slots.seatsHeld} - ${row.count}`}).where(eq(slots.id,row.slot));
    await releaseDemoScenario(tx,row.slot);
    return true;
  });
}

// Only the original opening receipt can reserve more seats. Keep already confirmed
// parties intact by giving the extra players a separate request for staff review.
export async function addMatchPlayers(code:string,token:string,extra:number,expectedHeld:number) {
  if (!Number.isInteger(extra)||extra<1||extra>20||!Number.isInteger(expectedHeld)) return false;
  const digest=createHash("sha256").update(token).digest("hex");
  return withService(async tx=>{
    const owner=()=>tx.select({slot:bookings.slotId,scenario:bookings.scenarioId,name:bookings.name,phone:bookings.phone,contactChannel:bookings.contactChannel,version:bookings.consentTextVersion,maximum:scenarios.playersMax})
      .from(bookings).innerJoin(bookingAccessTokens,eq(bookingAccessTokens.bookingId,bookings.id))
      .innerJoin(scenarios,eq(scenarios.id,bookings.scenarioId))
      .where(and(eq(bookings.code,code),eq(bookingAccessTokens.tokenHash,digest),
        eq(bookingAccessTokens.canManageMatch,true),gt(bookingAccessTokens.expiresAt,sql`clock_timestamp()`),
        eq(bookings.isMatch,true),eq(scenarios.status,"published"),sql`${bookings.status}<>'cancelled'`));
    const [row]=await owner();
    if(!row)return false;
    await tx.select({id:slots.id}).from(slots).where(eq(slots.id,row.slot)).for("update");
    const [current]=await owner();
    if(!current||current.slot!==row.slot||current.scenario!==row.scenario)return false;
    const [reserved]=await tx.update(slots).set({seatsHeld:sql`${slots.seatsHeld}+${extra}`})
      .where(and(eq(slots.id,current.slot),eq(slots.status,"open"),eq(slots.scenarioId,current.scenario),
        eq(slots.seatsHeld,expectedHeld),beforeDeadline,notExported,
        sql`${slots.seatsHeld}+${extra}<=least(${slots.seatsMax},${current.maximum})`)).returning({id:slots.id});
    if(!reserved)return false;
    const [added]=await tx.insert(bookings).values({
      code:makeCode(),slotId:current.slot,scenarioId:current.scenario,name:current.name,phone:current.phone,contactChannel:current.contactChannel,
      playerCount:extra,isMatch:true,status:"awaiting_contact",consentAt:new Date(),consentTextVersion:current.version,
      internalNote:"Chủ kèo bổ sung người · "+code
    }).returning({id:bookings.id});
    if(!current.version.startsWith("demo-v2:")) {
      await enqueueSheetsSync(tx,"booking",added.id);
      await alertStaff(tx,added.id);
    }
    return true;
  });
}

type MatchEdit =
  | { action:"close"|"reopen"|"cancel"; expected:string }
  | { action:"note"; note:string }
  | { action:"member"; id:string; name:string; phone:string; channel:string; count:number; expected:string };

export async function manageMatch(slotId:string,edit:MatchEdit,actorStaffId:string) {
  return withService(async tx=>{
    const [slot]=await tx.select({held:slots.seatsHeld,limit:slots.seatsMax,scenario:slots.scenarioId})
      .from(slots).where(and(eq(slots.id,slotId),eq(slots.status,"open"),gt(slots.startAt,sql`clock_timestamp()`))).for("update");
    if(!slot?.scenario)return false;
    const [exported]=await tx.select({id:sessions.id}).from(sessions).where(eq(sessions.slotId,slotId));
    if(exported)return false;
    const active=await tx.select().from(bookings).where(and(eq(bookings.slotId,slotId),sql`${bookings.status}<>'cancelled'`)).for("update");
    if(!active.length||active.some(b=>!b.isMatch||b.scenarioId!==slot.scenario)||active.reduce((n,b)=>n+b.playerCount,0)!==slot.held)return false;
    if("expected" in edit && edit.expected!==active.map(b=>b.id+":"+b.playerCount+":"+b.status).sort().join(","))return false;
    const trial=active[0].consentTextVersion.startsWith("demo-v2:");
    const changed:string[]=[];
    let held=slot.held;
    if(edit.action==="member"){
      const old=active.find(b=>b.id===edit.id);
      if(edit.id&&!old)return false;
      const [script]=await tx.select({max:scenarios.playersMax}).from(scenarios).where(eq(scenarios.id,slot.scenario));
      held+=edit.count-(old?.playerCount??0);
      if(!script||held>Math.min(slot.limit,script.max)||!Number.isInteger(edit.count)||edit.count<1)return false;
      const fields={name:edit.name,phone:edit.phone,contactChannel:edit.channel,playerCount:edit.count};
      if(old){
        await tx.update(bookings).set(fields).where(eq(bookings.id,old.id));
        changed.push(old.id);
      }else{
        if(active.some(b=>b.phone===edit.phone))return false;
        const [added]=await tx.insert(bookings).values({...fields,code:makeCode(),slotId,scenarioId:slot.scenario,isMatch:true,
          consentAt:new Date(),consentTextVersion:trial?"demo-v2:assigned":"admin-chat-v1",status:"confirmed"})
          .returning({id:bookings.id});
        changed.push(added.id);
      }
      await tx.update(slots).set({seatsHeld:held}).where(eq(slots.id,slotId));
    }else if(edit.action==="cancel"){
      const [payment]=await tx.select({id:bookingPayments.id}).from(bookingPayments)
        .innerJoin(bookings,eq(bookings.id,bookingPayments.bookingId)).where(and(eq(bookings.slotId,slotId),sql`${bookings.status}<>'cancelled'`)).limit(1);
      if(payment)return false;
      await tx.update(bookings).set({status:"cancelled"}).where(eq(bookings.slotId,slotId));
      await tx.update(slots).set({status:"closed",matchClosed:true,seatsHeld:0}).where(eq(slots.id,slotId));
      changed.push(...active.map(b=>b.id));
      held=0;
    }else{
      await tx.update(slots).set(edit.action==="note"?{matchNote:edit.note}:{matchClosed:edit.action==="close"}).where(eq(slots.id,slotId));
    }
    await tx.insert(auditLog).values({actorStaffId,source:"portal",tableName:"slots",rowId:slotId,action:"match_"+edit.action,after:{held,changed}});
    if(!trial)for(const id of changed)await enqueueSheetsSync(tx,"booking",id);
    return true;
  });
}
