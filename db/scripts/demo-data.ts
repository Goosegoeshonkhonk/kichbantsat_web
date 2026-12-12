import { randomBytes } from "node:crypto";
import { config } from "dotenv";
import { and, asc, eq, inArray, like, or, sql } from "drizzle-orm";
import { withService } from "../client";
import {
  bookingPayments, bookings, contentDrafts, contentRevisions, locations, newsPosts, notificationsLog, outboxEvents,
  rooms, scenarioLocations, scenarios, sessions, slotTemplates, slots, staff,
} from "../schema";
import { buildDemoSlots, DEMO_LOCATIONS, DEMO_NEWS, DEMO_PREFIX, DEMO_WEEKLY_TEMPLATES } from "../seed/demo-data";

config({ path: ".env.local", quiet: true });

/**
 * pnpm demo:apply  — adds demo locations, rooms, weekly templates, 28 days of slots, news and a few bookings.
 * pnpm demo:remove — deletes exactly those rows (found through the "demo-" slug prefix) and nothing else.
 * Dev database only: there is deliberately no flag to run it anywhere else.
 */
const DEMO_LIKE = `${DEMO_PREFIX}%`;
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const SAMPLE_GUESTS = [
  { name: "Nhóm Minh Anh", phone: "0900000101" },
  { name: "Nhóm Hoàng Long", phone: "0900000102" },
  { name: "Nhóm Thu Trang", phone: "0900000103" },
];

function makeCode() {
  return `KBS-${Array.from(randomBytes(8), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("")}`;
}

async function remove() {
  return withService(async (tx) => {
    const demoLocations = await tx.select({ id: locations.id }).from(locations).where(like(locations.slug, DEMO_LIKE));
    const locationIds = demoLocations.map((row) => row.id);
    const demoNews = await tx.select({ id: newsPosts.id }).from(newsPosts).where(like(newsPosts.slug, DEMO_LIKE));
    const newsIds = demoNews.map((row) => row.id);
    const slotIds = locationIds.length ? (await tx.select({ id: slots.id }).from(slots).where(inArray(slots.locationId, locationIds))).map((row) => row.id) : [];
    const bookingIds = slotIds.length ? (await tx.select({ id: bookings.id }).from(bookings).where(inArray(bookings.slotId, slotIds))).map((row) => row.id) : [];
    const targetIds = [...bookingIds, ...slotIds];

    if (targetIds.length) {
      await tx.delete(outboxEvents).where(or(
        sql`${outboxEvents.payload}->>'targetId' in ${targetIds}`,
        sql`${outboxEvents.payload}->>'entityId' in ${targetIds}`,
      ));
      await tx.delete(notificationsLog).where(inArray(notificationsLog.targetId, targetIds));
    }
    if (bookingIds.length) {
      await tx.delete(bookingPayments).where(inArray(bookingPayments.bookingId, bookingIds));
      await tx.delete(bookings).where(inArray(bookings.id, bookingIds));
    }
    if (slotIds.length) {
      await tx.delete(sessions).where(inArray(sessions.slotId, slotIds));
      await tx.delete(slots).where(inArray(slots.id, slotIds));
    }
    const contentIds = [...locationIds, ...newsIds];
    if (contentIds.length) {
      await tx.delete(contentDrafts).where(inArray(contentDrafts.entityId, contentIds));
      await tx.delete(contentRevisions).where(inArray(contentRevisions.entityId, contentIds));
    }
    if (locationIds.length) {
      await tx.delete(slotTemplates).where(inArray(slotTemplates.locationId, locationIds));
      await tx.delete(rooms).where(inArray(rooms.locationId, locationIds));
      await tx.delete(scenarioLocations).where(inArray(scenarioLocations.locationId, locationIds));
      await tx.delete(locations).where(inArray(locations.id, locationIds));
    }
    if (newsIds.length) await tx.delete(newsPosts).where(inArray(newsPosts.id, newsIds));
    return { locations: locationIds.length, slots: slotIds.length, bookings: bookingIds.length, news: newsIds.length };
  });
}

async function apply() {
  return withService(async (tx) => {
    const [existing] = await tx.select({ id: locations.id }).from(locations).where(like(locations.slug, DEMO_LIKE)).limit(1);
    if (existing) throw new Error("Dữ liệu demo đã có. Chạy pnpm demo:remove trước nếu muốn tạo lại.");

    const published = await tx.select({ id: scenarios.id, slug: scenarios.slug, playersMin: scenarios.playersMin, playersMax: scenarios.playersMax, durationMax: scenarios.durationMax })
      .from(scenarios).where(eq(scenarios.status, "published")).orderBy(asc(scenarios.name));
    if (!published.length) throw new Error("Chưa có kịch bản published. Chạy pnpm db:seed trước.");
    const scenarioBySlug = new Map(published.map((scenario) => [scenario.slug, scenario]));

    const templateRows: Array<{ key: string; id: string; locationId: string; weekday: number; startTime: string; durationMinutes: number }> = [];
    for (const demo of DEMO_LOCATIONS) {
      const { rooms: demoRooms, ...fields } = demo;
      const [location] = await tx.insert(locations).values({ ...fields, active: true }).returning({ id: locations.id });
      const roomRows = await tx.insert(rooms).values(demoRooms.map((room) => ({ ...room, locationId: location.id }))).returning({ id: rooms.id });
      await tx.insert(scenarioLocations).values(published.map((scenario) => ({ scenarioId: scenario.id, locationId: location.id }))).onConflictDoNothing();
      for (const [index, template] of DEMO_WEEKLY_TEMPLATES.entries()) {
        const scenario = template.scenarioSlug ? scenarioBySlug.get(template.scenarioSlug) : undefined;
        if (template.scenarioSlug && (!scenario || template.durationMinutes < scenario.durationMax)) continue;
        const [row] = await tx.insert(slotTemplates).values({
          locationId: location.id,
          roomId: roomRows[template.roomIndex].id,
          scenarioId: scenario?.id ?? null,
          weekday: template.weekday,
          startTime: template.startTime,
          durationMinutes: template.durationMinutes,
          seatsMax: template.seatsMax,
        }).returning({ id: slotTemplates.id });
        templateRows.push({ key: `${demo.slug}#${index}`, id: row.id, locationId: location.id, weekday: template.weekday, startTime: template.startTime, durationMinutes: template.durationMinutes });
      }
    }

    // Same rows the cron generator would create (same template id + start time), so the next tick adds nothing twice.
    const templatesByKey = new Map(templateRows.map((row) => [row.key, row]));
    let slotCount = 0;
    for (const slot of buildDemoSlots(templateRows, new Date())) {
      const template = templatesByKey.get(slot.key)!;
      const [source] = await tx.select({ roomId: slotTemplates.roomId, scenarioId: slotTemplates.scenarioId, seatsMax: slotTemplates.seatsMax }).from(slotTemplates).where(eq(slotTemplates.id, template.id));
      const inserted = await tx.insert(slots).values({
        locationId: template.locationId, roomId: source.roomId, scenarioId: source.scenarioId, scenarioConfirmed: Boolean(source.scenarioId),
        templateId: template.id, startAt: slot.startAt, endAt: slot.endAt, seatsMax: source.seatsMax, status: "open",
      }).onConflictDoNothing().returning({ id: slots.id });
      slotCount += inserted.length;
    }

    const now = Date.now();
    await tx.insert(newsPosts).values(DEMO_NEWS.map((post) => ({
      slug: post.slug, title: post.title, summary: post.summary, body: post.body, coverAlt: "",
      status: "published" as const, publishedAt: new Date(now - post.daysAgo * 24 * 60 * 60 * 1000),
    })));

    // A few groups waiting for a call, so "Cần xử lý" has something to work on. Inserted directly:
    // no outbox events, so nothing is ever sent to these sample numbers.
    const openSlots = await tx.select({ id: slots.id, scenarioId: slots.scenarioId, seatsMax: slots.seatsMax })
      .from(slots).innerJoin(locations, eq(locations.id, slots.locationId))
      .where(and(like(locations.slug, DEMO_LIKE), sql`${slots.startAt} > now() + interval '1 day'`, eq(slots.seatsHeld, 0)))
      .orderBy(asc(slots.startAt)).limit(SAMPLE_GUESTS.length);
    let bookingCount = 0;
    for (const [index, slot] of openSlots.entries()) {
      const scenario = slot.scenarioId ? published.find((row) => row.id === slot.scenarioId) : published[index % published.length];
      if (!scenario || scenario.playersMin > slot.seatsMax) continue;
      await tx.insert(bookings).values({
        code: makeCode(), slotId: slot.id, scenarioId: scenario.id, name: SAMPLE_GUESTS[index].name, phone: SAMPLE_GUESTS[index].phone,
        playerCount: scenario.playersMin, consentAt: new Date(), consentTextVersion: "demo",
      });
      await tx.update(slots).set({ seatsHeld: sql`${slots.seatsHeld} + ${scenario.playersMin}` }).where(eq(slots.id, slot.id));
      bookingCount += 1;
    }

    const [admin] = await tx.select({ id: staff.id }).from(staff).where(eq(staff.username, "admin")).limit(1);
    return { locations: DEMO_LOCATIONS.length, templates: templateRows.length, slots: slotCount, news: DEMO_NEWS.length, bookings: bookingCount, adminFound: Boolean(admin) };
  });
}

/** Public pages cache content for 24 hours; ask the running app to drop that cache. Best effort. */
async function refreshPublicCache() {
  const appUrl = process.env.APP_URL;
  const secret = process.env.CRON_SECRET;
  if (!appUrl || !secret) return "bỏ qua (thiếu APP_URL hoặc CRON_SECRET)";
  try {
    const response = await fetch(new URL("/api/revalidate", appUrl), { method: "POST", headers: { authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(8_000) });
    return response.ok ? "đã làm mới" : `app trả ${response.status}`;
  } catch {
    return "app chưa chạy; trang sẽ cập nhật khi khởi động lại";
  }
}

async function main() {
  if (process.env.APP_ENV !== "development") throw new Error("Dữ liệu demo chỉ chạy trên database dev (APP_ENV=development).");
  const command = process.argv[2];
  if (command === "apply") console.log("Đã tạo dữ liệu demo:", await apply());
  else if (command === "remove") console.log("Đã xoá dữ liệu demo:", await remove());
  else throw new Error("Cách dùng: pnpm demo:apply | pnpm demo:remove");
  console.log("Cache trang khách:", await refreshPublicCache());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
