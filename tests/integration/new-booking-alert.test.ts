import { randomUUID } from "node:crypto";
import { eq, inArray, like, or } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { withService } from "@/db/client";
import { automations, bookingAccessTokens, bookings, bookingSubmitLimits, locations, notificationsLog, outboxEvents, scenarioLocations, scenarios, slots } from "@/db/schema";
import { addMatchPlayers, createPublicBooking } from "@/modules/booking";
import { getNotificationOutboxHandlers } from "@/modules/notifications";
import { drainOutbox } from "@/modules/system";

const KEY = "booking_new";
const [locationId, scenarioId] = [randomUUID(), randomUUID()];
const slotIds = [randomUUID(), randomUUID(), randomUUID()];
const tag = locationId.slice(0, 8);
const clients: string[] = [];
let wasEnabled: boolean | undefined;

const book = async (slotId: string, phone: string, mode?: "open") => {
  const client = randomUUID().replaceAll("-", "");
  clients.push(client);
  const result = await createPublicBooking({ locationId, scenarioId, slotId, playerCount: 2, npcRequested: false, costumeRequested: false, consent: true, name: "Khách Bí Mật", phone, mode }, client);
  if (!result.ok) throw new Error(result.reason);
  const [booking] = await withService((tx) => tx.select().from(bookings).where(eq(bookings.code, result.code)));
  return { ...booking, token: result.token };
};
const alertsFor = (bookingId: string) => withService((tx) => tx.select().from(outboxEvents).where(eq(outboxEvents.dedupeKey, `${KEY}:${bookingId}`)));
const deliver = async (bookingId: string) => {
  const sent: { chat_id: string; text: string }[] = [];
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-token");
  vi.stubEnv("TELEGRAM_OPERATIONS_CHAT_ID", "-100");
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    return Response.json({ ok: true, result: { message_id: 7 } });
  }));
  await drainOutbox({ eventIds: (await alertsFor(bookingId)).map((event) => event.id), handlers: getNotificationOutboxHandlers() });
  return sent;
};
const setEnabled = (enabled: boolean) => withService((tx) => tx.update(automations).set({ enabled }).where(eq(automations.key, KEY)));

describe.skipIf(!process.env.DATABASE_URL)("telling the staff about a new booking", () => {
  beforeAll(() => withService(async (tx) => {
    [{ wasEnabled }] = await tx.select({ wasEnabled: automations.enabled }).from(automations).where(eq(automations.key, KEY));
    await tx.insert(locations).values({ id: locationId, city: "Test", name: `Báo khách ${tag}`, slug: `alert-${tag}` });
    await tx.insert(scenarios).values({ id: scenarioId, slug: `alert-${tag}`, name: `Hồ sơ ${tag}`, difficulty: 1, playersMin: 2, playersMax: 6, durationMin: 60, durationMax: 120, priceDay: 0, priceNight: 0, status: "published" });
    await tx.insert(scenarioLocations).values({ scenarioId, locationId });
    await tx.insert(slots).values(slotIds.map((id, index) => ({ id, locationId, scenarioId, scenarioConfirmed: true, seatsMax: 6, startAt: new Date(Date.now() + (index + 1) * 86_400_000), endAt: new Date(Date.now() + (index + 1) * 86_400_000 + 7_200_000) })));
  }));
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  afterAll(() => withService(async (tx) => {
    if (wasEnabled !== undefined) await tx.update(automations).set({ enabled: wasEnabled }).where(eq(automations.key, KEY));
    const ids = (await tx.select({ id: bookings.id }).from(bookings).where(inArray(bookings.slotId, slotIds))).map((row) => row.id);
    if (ids.length) {
      await tx.delete(outboxEvents).where(or(...ids.map((id) => like(outboxEvents.dedupeKey, `%:${id}`))));
      await tx.delete(notificationsLog).where(inArray(notificationsLog.targetId, ids));
      await tx.delete(bookingAccessTokens).where(inArray(bookingAccessTokens.bookingId, ids));
      await tx.delete(bookings).where(inArray(bookings.id, ids));
    }
    await tx.delete(bookingSubmitLimits).where(inArray(bookingSubmitLimits.key, clients));
    await tx.delete(slots).where(inArray(slots.id, slotIds));
    await tx.delete(scenarioLocations).where(eq(scenarioLocations.locationId, locationId));
    await tx.delete(scenarios).where(eq(scenarios.id, scenarioId));
    await tx.delete(locations).where(eq(locations.id, locationId));
  }));

  it("sends one message with the session, and nothing that identifies the guest", async () => {
    await setEnabled(true);
    const booking = await book(slotIds[0], "0900000001");
    const sent = await deliver(booking.id);
    expect(sent).toHaveLength(1);
    expect(sent[0].chat_id).toBe("-100");
    for (const part of [booking.code, `Hồ sơ ${tag}`, `Báo khách ${tag}`, "2 người"]) expect(sent[0].text).toContain(part);
    expect(sent[0].text).not.toMatch(/Khách Bí Mật|0900000001|\{\{/);
    expect(await deliver(booking.id)).toEqual([]);
  });

  it("stays quiet when somebody already dealt with the booking", async () => {
    await setEnabled(true);
    const booking = await book(slotIds[1], "0900000002");
    await withService((tx) => tx.update(bookings).set({ status: "confirmed" }).where(eq(bookings.id, booking.id)));
    expect(await alertsFor(booking.id)).toHaveLength(1);
    expect(await deliver(booking.id)).toEqual([]);
  });

  it("also tells the staff when a match owner adds players, and respects the off switch", async () => {
    await setEnabled(false);
    const owner = await book(slotIds[2], "0900000003", "open");
    expect(await deliver(owner.id)).toEqual([]);
    expect(await addMatchPlayers(owner.code, owner.token, 1, 2)).toBe(true);
    const [added] = (await withService((tx) => tx.select().from(bookings).where(eq(bookings.slotId, slotIds[2])))).filter((row) => row.id !== owner.id);
    expect(await alertsFor(added.id)).toHaveLength(1);
  });
});
