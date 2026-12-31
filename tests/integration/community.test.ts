import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import {
  auditLog,
  promotions,
  rankingIssues,
  bookings,
  bookingSubmitLimits,
  dmProfiles,
  dmScripts,
  guestReviews,
  locations,
  outboxEvents,
  scenarios,
  scenarioLocations,
  sessions,
  shelfEntries,
  slots,
  staff,
  staffRoles,
} from "@/db/schema";
import {
  createPublicBooking,
  staffAgenda,
  editEditorial,
  currentOffer,
  chinaRanking,
  editCommunity,
  discoveryData,
  communityIndex,
  listPublicBookingOptions,
  publicCommunity,
  resolveBookingContact,
  reviewAccess,
  submitReview,
  updateSlotAssignments,
} from "@/modules/booking";

const locationId = randomUUID(),
  scenarioId = randomUUID(),
  slotId = randomUUID(),
  staffId = randomUUID(),
  dm = randomUUID();
const slug = "test-" + scenarioId;
const keys: string[] = [];
function key() {
  const id = randomUUID().replaceAll("-", "");
  keys.push(id);
  return id;
}
const request = {
  locationId,
  scenarioId,
  slotId,
  dm,
  phone: "0910000000",
  playerCount: 2,
  name: "Test",
  npcRequested: false,
  costumeRequested: false,
  consent: true as const,
};

describe.skipIf(!process.env.DATABASE_URL)("public matches, DM and reviews", () => {
  beforeAll(() =>
    withService(async (tx) => {
      await tx.insert(locations).values({ id: locationId, slug, name: "Test", city: "Test" });
      await tx.insert(scenarios).values({
        id: scenarioId,
        slug,
        name: "Kịch bản thử",
        difficulty: 2,
        playersMin: 3,
        playersMax: 3,
        durationMin: 60,
        durationMax: 90,
        priceDay: 0,
        priceNight: 0,
        status: "published",
      });
      await tx.insert(scenarioLocations).values({ scenarioId, locationId });
      await tx.insert(staff).values({ id: staffId, name: "Private", email: slug + "@example.test" });
      await tx.insert(staffRoles).values({ staffId, locationId, role: "gm" });
      await tx.insert(dmProfiles).values({ id: dm, staffId, alias: "DM thử", style: "Hài hước", published: true });
      await tx.insert(dmScripts).values({ profileId: dm, scenarioId, comment: "Thử", favorite: true });
      await tx.insert(slots).values({
        id: slotId,
        scenarioId,
        locationId,
        startAt: new Date(Date.now() + 86400000),
        endAt: new Date(Date.now() + 93600000),
        assignedStaffId: staffId,
        seatsMax: 8,
      });
    }),
  );
  afterAll(() =>
    withService(async (tx) => {
      const ids = (await tx.select({ id: bookings.id }).from(bookings).where(eq(bookings.slotId, slotId))).map(
        (b) => b.id,
      );
      await tx.delete(guestReviews).where(inArray(guestReviews.bookingId, ids));
      await tx.delete(sessions).where(eq(sessions.slotId, slotId));
      await tx.delete(outboxEvents).where(inArray(sql`${outboxEvents.payload}->>'targetId'`, ids));
      await tx.delete(auditLog).where(eq(auditLog.actorStaffId, staffId));
      await tx.delete(bookings).where(eq(bookings.slotId, slotId));
      await tx.delete(bookingSubmitLimits).where(inArray(bookingSubmitLimits.key, keys));
      await tx.delete(slots).where(eq(slots.id, slotId));
      await tx.delete(dmProfiles).where(eq(dmProfiles.id, dm));
      await tx.delete(shelfEntries).where(eq(shelfEntries.scenarioId, scenarioId));
      await tx.delete(promotions).where(eq(promotions.editor, staffId));
      await tx.delete(rankingIssues).where(eq(rankingIssues.editor, staffId));
      await tx.delete(staff).where(eq(staff.id, staffId));
      await tx.delete(scenarioLocations).where(eq(scenarioLocations.scenarioId, scenarioId));
      await tx.delete(scenarios).where(eq(scenarios.id, scenarioId));
      await tx.delete(locations).where(eq(locations.id, locationId));
    }),
  );
  it("scopes approved promotions to the correct city, page and active window", async () => {
    const base = {
      kind: "popup",
      title: slug,
      href: "/ghep-keo",
      desktop: "/illustrations/story-theatre.webp",
      mobile: "/illustrations/hero-0-480.webp",
      alt: "Test",
      cta: "Xem",
      city: "Hà Nội",
      locationId: "",
      start: "2024-01-01T00:00",
      end: "2090-01-01T00:00",
      priority: 999,
      days: 7,
    };
    for (const invalid of [
      { href: "//test.invalid" },
      { href: "/co-so/../admin" },
      { mobile: "https://external.test/x.webp" },
      { locationId },
      { days: 1 },
      { end: base.start },
    ])
      expect(await editEditorial(staffId, { ...base, ...invalid })).toBe(false);
    expect(await editEditorial(staffId, base)).toBe(true);
    const [draft] = await withService((tx) => tx.select().from(promotions).where(eq(promotions.editor, staffId)));
    expect(draft.published).toBe(false);
    const toggle = { kind: "offer-status", id: draft.id };
    expect(await editEditorial(staffId, { ...toggle, state: "show" })).toBe(true);
    expect((await currentOffer("Hà Nội"))?.title).toBe(slug);
    expect((await currentOffer("Hà Nội", slug))?.title).not.toBe(slug);
    expect((await currentOffer(null))?.title).not.toBe(slug);
    expect((await currentOffer("Hải Phòng"))?.title).not.toBe(slug);
    expect(await editEditorial(staffId, { ...toggle, state: "hide" })).toBe(true);
    expect((await currentOffer("Hà Nội"))?.title).not.toBe(slug);
  });
  it("checks calendar windows, duplicates, mapping and permission before publishing", async () => {
    const base = {
      kind: "cn",
      date: "2100-05-15",
      period: "quarter",
      method: "Test",
      source: "https://example.test",
      rows: "7 | Tựa | " + slug,
    };
    for (const invalid of [
      { date: "2100-02-29" },
      { source: "http://example.test" },
      { rows: "2 | Tựa | missing-" + slug },
      { rows: base.rows + "\n" + base.rows },
    ])
      expect(await editEditorial(staffId, { ...base, ...invalid })).toBe(false);
    expect(await editEditorial(staffId, base)).toBe(true);
    const [draft] = await withService((tx) => tx.select().from(rankingIssues).where(eq(rankingIssues.editor, staffId)));
    expect(draft.startsAt.toISOString()).toBe("2100-03-31T16:00:00.000Z");
    expect(draft.endsAt.toISOString()).toBe("2100-06-30T16:00:00.000Z");
    const toggle = { kind: "cn-status", id: draft.id, state: "show" };
    expect(await editEditorial(staffId, toggle)).toBe(false);
    expect(await editEditorial(staffId, { ...toggle, rights: "on" })).toBe(true);
    expect((await chinaRanking("quarter"))?.rows.some((r) => r.slug === slug)).toBeFalsy();
    expect(await editEditorial(staffId, { ...toggle, state: "hide" })).toBe(true);
  });
  it("shows only approved entries in the applicable city and time window", async () => {
    const base = {
      kind: "entry",
      scenarioId,
      city: "Hà Nội",
      shelf: "de",
      start: "2020-01-01T12:00",
      end: "",
      priority: 1,
      reason: "Dễ theo",
      published: true,
    };
    expect(await editCommunity(staffId, base)).toBe(true);
    expect(await editCommunity(staffId, { ...base, shelf: "hot", published: false })).toBe(true);
    expect(await editCommunity(staffId, { ...base, shelf: "moi" })).toBe(true);
    expect(await editCommunity(staffId, { ...base, end: "2019-01-01T12:00" })).toBe(false);
    expect((await discoveryData("Hà Nội")).entries.filter((e) => e.slug === slug).map((e) => e.key)).toEqual(["de"]);
    expect((await discoveryData("Bắc Ninh")).entries.some((e) => e.slug === slug)).toBe(false);
  });
  it("stops accepting new groups at the cutoff", async () => {
    const id = randomUUID();
    await withService((tx) =>
      tx.insert(slots).values({
        id,
        scenarioId,
        locationId,
        assignedStaffId: staffId,
        seatsMax: 3,
        startAt: new Date(Date.now() + 600000),
        endAt: new Date(Date.now() + 9000000),
      }),
    );
    try {
      expect((await createPublicBooking({ ...request, slotId: id, mode: "open" }, key())).ok).toBe(false);
    } finally {
      await withService((tx) => tx.delete(slots).where(eq(slots.id, id)));
    }
  });
  it("rejects conflicting DM assignments, then releases an abandoned match exactly once", async () => {
    const other = randomUUID();
    await withService((tx) =>
      tx.insert(slots).values({
        id: other,
        locationId,
        scenarioId,
        assignedStaffId: staffId,
        seatsMax: 3,
        startAt: new Date(Date.now() + 86500000),
        endAt: new Date(Date.now() + 93700000),
      }),
    );
    try {
      expect((await createPublicBooking({ ...request, mode: "open" }, key())).ok).toBe(false);
    } finally {
      await withService((tx) => tx.delete(slots).where(eq(slots.id, other)));
    }
    expect((await communityIndex())["doi-ngu-dm"]).toBe(true);
    const result = await createPublicBooking({ ...request, mode: "open" }, key());
    if (!result.ok) throw Error(result.reason);
    const [row] = await withService((tx) => tx.select().from(bookings).where(eq(bookings.code, result.code)));
    const agenda = await staffAgenda(staffId);
    expect(agenda.shifts.some((s) => s.id === slotId)).toBe(true);
    expect(agenda.queue).toEqual([]);
    expect(await resolveBookingContact(row.id, staffId, "cancel", true)).toBe(false);
    await withService((tx) => tx.insert(staffRoles).values({ staffId, locationId, role: "page_duty" }));
    expect((await staffAgenda(staffId)).queue.map((b) => b.id)).toContain(row.id);
    expect(await resolveBookingContact(row.id, staffId, "cancel", true)).toBe(true);
    expect(await resolveBookingContact(row.id, staffId, "cancel")).toBe(false);
    const current = (await listPublicBookingOptions()).slots.find((s) => s.id === slotId);
    expect(current).toMatchObject({ seatsHeld: 0, isMatch: false });
    expect((await createPublicBooking({ ...request, mode: "join", playerCount: 1 }, key())).ok).toBe(false);
  });
  // About 40 sequential round trips to the shared dev database: over the default 30 s on a slow link.
  it("rejects stale groups and wrong DM, serializes the final seat, moderates a single post-session review", { timeout: 90_000 }, async () => {
    expect((await createPublicBooking(request, key())).ok).toBe(false);
    expect((await createPublicBooking({ ...request, mode: "join" }, key())).ok).toBe(false);
    expect((await createPublicBooking({ ...request, mode: "open", dm: randomUUID() }, key())).ok).toBe(false);
    const result = await createPublicBooking({ ...request, mode: "open", firstTime: true }, key());
    if (!result.ok) throw Error(result.reason);
    const [booking] = await withService((tx) => tx.select().from(bookings).where(eq(bookings.code, result.code)));
    expect(booking).toMatchObject({ isMatch: true, requestedDmId: staffId, firstTime: true });
    // Staff confirm a match guest once they reach them, before the group reaches the script's
    // minimum; only exporting the session still waits for enough players.
    expect(await resolveBookingContact(booking.id, staffId, "confirm")).toBe(true);
    expect(
      (await updateSlotAssignments({ slotId, scenarioId, roomId: randomUUID(), guideId: randomUUID() }, staffId)).ok,
    ).toBe(false);
    const slot = (await listPublicBookingOptions()).slots.find((s) => s.id === slotId);
    expect(slot?.isMatch).toBe(true);
    expect(JSON.stringify(slot)).not.toContain(staffId);
    expect((await createPublicBooking({ ...request, dm: undefined, mode: "join", playerCount: 1 }, key())).ok).toBe(false);
    // A joiner plays with the DM the group already has and cannot pick one.
    expect(await createPublicBooking({ ...request, phone: "0910000003", mode: "join", playerCount: 1 }, key()))
      .toMatchObject({ ok: false, reason: "invalid" });
    const winners = await Promise.all(
      ["0910000001", "0910000002"].map((phone) =>
        createPublicBooking({ ...request, dm: undefined, phone, mode: "join", playerCount: 1 }, key()),
      ),
    );
    expect(winners.filter((w) => w.ok)).toHaveLength(1);
    // Already confirmed above: a second confirm changes nothing.
    expect(await resolveBookingContact(booking.id, staffId, "confirm")).toBe(false);
    const input = { stars: 5, body: "Một buổi rất vui", dmStars: 4, dmBody: "Hướng dẫn tận tình", consent: "on" };
    expect(await submitReview(result.code, result.token, input)).toBe(false);
    await withService(async (tx) => {
      await tx
        .update(slots)
        .set({ startAt: new Date(Date.now() - 10000000), endAt: new Date(Date.now() - 1000) })
        .where(eq(slots.id, slotId));
      await tx.insert(sessions).values({ slotId, code: slug, exportedBy: staffId });
    });
    expect(await reviewAccess(result.code, "bad")).toBeNull();
    expect(await reviewAccess(result.code, result.token)).toMatchObject({ submitted: false, alias: "DM thử" });
    const saved = await Promise.all([1, 2].map(() => submitReview(result.code, result.token, input)));
    expect(saved.filter(Boolean)).toHaveLength(1);
    expect((await publicCommunity(slug)).reviews).toHaveLength(0);
    const [row] = await withService((tx) =>
      tx.select().from(guestReviews).where(eq(guestReviews.bookingId, booking.id)),
    );
    const stats = async () => (await discoveryData(null, "year")).ranking.find(r => r.slug === slug);
    expect(await stats()).toMatchObject({ count: 1, players: 2, positive: 0 });
    await editCommunity(staffId, { kind: "review", id: row.id, status: "published" });
    expect(await stats()).toMatchObject({ count: 1, players: 2, positive: 1 });
    await withService(tx => tx.update(guestReviews).set({stars: 3}).where(eq(guestReviews.id,row.id)));
    expect((await stats())?.positive).toBe(0);
    await withService(tx => tx.update(guestReviews).set({stars: 4}).where(eq(guestReviews.id,row.id)));
    expect((await stats())?.positive).toBe(1);
    await withService(tx => tx.update(guestReviews).set({stars: 5}).where(eq(guestReviews.id,row.id)));
    const published = await publicCommunity(slug);
    expect(published.reviews[0]).toMatchObject({ stars: 5, dmStars: 4, dm });
    expect(JSON.stringify(published)).not.toContain(request.phone);
    await editCommunity(staffId, { kind: "review", id: row.id, status: "hidden" });
    expect((await stats())?.positive).toBe(0);
    expect((await publicCommunity(slug)).reviews).toHaveLength(0);
  });
});
