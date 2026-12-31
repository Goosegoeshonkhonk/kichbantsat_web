import { createHash } from "node:crypto";
import { and, desc, eq, gt, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { type Db, withService } from "@/db/client";
import { CITY_OPTIONS } from "@/contracts/city";
import { parseVietnamLocalDateTime } from "../domain/validation";
import {
  shelfEntries,
  venueFigures,
  auditLog,
  bookingAccessTokens,
  bookings,
  dmProfiles,
  dmScripts,
  guestReviews,
  locations,
  scenarioLocations,
  scenarios,
  sessions,
  slots,
  staff,
  staffRoles,
} from "@/db/schema";

// Keep the staff key inside the service. A public profile is an explicit opt-in per script.
export function guidesQuery(tx: Db, profileId?: string) {
  return tx
    .select({
      staffId: staff.id,
      id: dmProfiles.id,
      alias: dmProfiles.alias,
      portrait: dmProfiles.portrait,
      style: dmProfiles.style,
      favorite: dmScripts.favorite,
      comment: dmScripts.comment,
      scenarioId: scenarios.id,
      slug: scenarios.slug,
      title: scenarios.name,
      locationId: locations.id,
      branch: locations.slug,
      location: locations.name,
      city: locations.city,
    })
    .from(dmProfiles)
    .innerJoin(staff, eq(staff.id, dmProfiles.staffId))
    .innerJoin(staffRoles, eq(staffRoles.staffId, staff.id))
    .innerJoin(locations, eq(locations.id, staffRoles.locationId))
    .innerJoin(dmScripts, eq(dmScripts.profileId, dmProfiles.id))
    .innerJoin(scenarios, eq(scenarios.id, dmScripts.scenarioId))
    .innerJoin(
      scenarioLocations,
      and(eq(scenarioLocations.scenarioId, scenarios.id), eq(scenarioLocations.locationId, locations.id)),
    )
    .where(
      and(
        eq(staff.active, true),
        eq(staffRoles.role, "gm"),
        eq(locations.active, true),
        eq(scenarios.status, "published"),
        eq(dmProfiles.published, true),
        profileId ? eq(dmProfiles.id, profileId) : undefined,
      ),
    )
    .orderBy(desc(dmScripts.favorite), dmProfiles.alias, scenarios.name);
}

export function publicCommunity(slug?: string, profileId?: string) {
  return withService(async (tx) => {
    const guides = (await guidesQuery(tx, profileId))
      .filter((g) => !slug || g.slug === slug)
      .map((g) => ({
        id: g.id,
        alias: g.alias,
        portrait: g.portrait,
        style: g.style,
        favorite: g.favorite,
        comment: g.comment,
        title: g.title,
        slug: g.slug,
        branch: g.branch,
        location: g.location,
        city: g.city,
      }));
    const reviews = await tx
      .select({
        slug: scenarios.slug,
        title: scenarios.name,
        stars: guestReviews.stars,
        body: guestReviews.body,
        dm: guestReviews.dmProfileId,
        dmStars: guestReviews.dmStars,
        dmBody: guestReviews.dmBody,
      })
      .from(guestReviews)
      .innerJoin(bookings, eq(bookings.id, guestReviews.bookingId))
      .innerJoin(scenarios, eq(scenarios.id, bookings.scenarioId))
      .where(
        and(
          eq(guestReviews.status, "published"),
          eq(bookings.status, "confirmed"),
          eq(scenarios.status, "published"),
          slug ? eq(scenarios.slug, slug) : undefined,
          profileId ? eq(guestReviews.dmProfileId, profileId) : undefined,
        ),
      )
      .orderBy(desc(guestReviews.createdAt))
      .limit(slug ? 24 : 200);
    return {
      guides,
      reviews: reviews.map((r) =>
        guides.some((g) => g.id === r.dm && g.slug === r.slug) ? r : { ...r, dm: null, dmBody: null, dmStars: null },
      ),
    };
  });
}

function played(tx: Db, code: string, token: string) {
  return tx
    .select({ bookingId: bookings.id, profile: dmProfiles.id, alias: dmProfiles.alias, existing: guestReviews.id })
    .from(bookings)
    .innerJoin(bookingAccessTokens, eq(bookingAccessTokens.bookingId, bookings.id))
    .innerJoin(slots, eq(slots.id, bookings.slotId))
    .innerJoin(sessions, eq(sessions.slotId, slots.id))
    .leftJoin(dmProfiles, and(eq(dmProfiles.staffId, slots.assignedStaffId), eq(dmProfiles.published, true)))
    .leftJoin(guestReviews, eq(guestReviews.bookingId, bookings.id))
    .where(
      and(
        eq(bookings.code, code),
        eq(bookingAccessTokens.tokenHash, createHash("sha256").update(token).digest("hex")),
        gt(bookingAccessTokens.expiresAt, sql`now()`),
        eq(bookings.status, "confirmed"),
        lt(slots.endAt, sql`now()`),
      ),
    )
    .limit(1);
}

export async function reviewAccess(code: string, token: string) {
  return withService(async (tx) => {
    const [row] = await played(tx, code, token);
    return row ? { alias: row.alias, submitted: !!row.existing } : null;
  });
}

const rating = z.coerce.number().int().min(1).max(5);
const message = z.string().trim().min(3).max(700);
const review = z.object({
  stars: rating,
  body: message,
  dmStars: rating.optional(),
  dmBody: message.optional(),
  consent: z.literal("on"),
});
export async function submitReview(code: string, token: string, input: unknown) {
  const data = review.safeParse(input);
  if (!data.success) return false;
  const { stars, body, dmStars, dmBody } = data.data;
  return withService(async (tx) => {
    const [row] = await played(tx, code, token);
    if (!row || row.existing || !!dmStars !== !!dmBody || (dmStars && !row.profile)) return false;
    const saved = await tx
      .insert(guestReviews)
      .values({ bookingId: row.bookingId, stars, body, dmStars, dmBody, dmProfileId: dmStars ? row.profile : null })
      .onConflictDoNothing()
      .returning({ id: guestReviews.id });
    return saved.length === 1;
  });
}

export function communityAdmin() {
  return withService(async (tx) => ({
    people: await tx
      .selectDistinct({ id: staff.id, name: staff.name })
      .from(staff)
      .innerJoin(staffRoles, eq(staff.id, staffRoles.staffId))
      .where(and(eq(staff.active, true), eq(staffRoles.role, "gm")))
      .orderBy(staff.name),
    figures: (await tx.select().from(venueFigures))[0],
    entries: await tx.select().from(shelfEntries).orderBy(desc(shelfEntries.startsAt)),
    profiles: await tx.select().from(dmProfiles),
    links: await tx.select().from(dmScripts),
    scripts: await tx.select({ id: scenarios.id, name: scenarios.name }).from(scenarios).orderBy(scenarios.name),
    reviews: await tx
      .select({ review: guestReviews, title: scenarios.name, alias: dmProfiles.alias })
      .from(guestReviews)
      .innerJoin(bookings, eq(bookings.id, guestReviews.bookingId))
      .innerJoin(scenarios, eq(bookings.scenarioId, scenarios.id))
      .leftJoin(dmProfiles, eq(guestReviews.dmProfileId, dmProfiles.id))
      .orderBy(desc(guestReviews.createdAt)),
  }));
}
const change = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("figures"),
    plays: z.coerce.number().int().min(1).max(2e9),
    visits: z.coerce.number().int().min(1).max(2e9),
    years: z.string().trim().min(1).max(32),
    published: z.boolean(),
  }),
  z.object({
    kind: z.literal("entry"),
    scenarioId: z.uuid(),
    city: z.enum(CITY_OPTIONS).or(z.literal("")),
    shelf: z.enum(["moi", "hot", "de"]),
    priority: z.coerce.number().int().min(0).max(999),
    start: z.string(),
    end: z.string(),
    reason: z.string().trim().min(2).max(160),
    published: z.boolean(),
  }),
  z.object({ kind: z.literal("toggle"), id: z.uuid(), published: z.boolean() }),
  z.object({ kind: z.literal("review"), id: z.uuid(), status: z.enum(["published", "hidden"]) }),
  z.object({
    kind: z.literal("profile"),
    staffId: z.uuid(),
    alias: z.string().trim().min(1).max(50),
    style: z.string().trim().min(1).max(140),
    portrait: z
      .string()
      .regex(/^\/(?:media|covers|illustrations|api\/media)\/[\w./-]+$/)
      .max(400)
      .or(z.literal(""))
      .transform((v) => v || null),
    published: z.boolean(),
  }),
  z.object({
    kind: z.literal("script"),
    profileId: z.uuid(),
    scenarioId: z.uuid(),
    favorite: z.boolean(),
    comment: z.string().trim().max(400),
    remove: z.boolean(),
  }),
]);
export async function editCommunity(actorStaffId: string, input: unknown) {
  const parsed = change.safeParse(input);
  if (!parsed.success) return false;
  const value = parsed.data;
  return withService(async (tx) => {
    let rowId: string;
    if (value.kind === "figures") {
      const { plays, visits, years, published } = value;
      await tx
        .insert(venueFigures)
        .values({ plays, visits, years, published })
        .onConflictDoUpdate({ target: venueFigures.id, set: { plays, visits, years, published } });
      rowId = "1";
    } else if (value.kind === "entry") {
      const { scenarioId, city, shelf, priority, reason, published } = value;
      const startsAt = parseVietnamLocalDateTime(value.start);
      if (!startsAt) return false;
      const endsAt = value.end
        ? parseVietnamLocalDateTime(value.end)
        : shelf === "moi"
          ? new Date(startsAt.getTime() + 30 * 86400000)
          : null;
      if ((value.end && !endsAt) || (endsAt && endsAt <= startsAt)) return false;
      const [entry] = await tx
        .insert(shelfEntries)
        .values({
          scenarioId,
          city: city || null,
          shelf,
          priority,
          reason,
          published,
          startsAt,
          endsAt,
          editor: actorStaffId,
        })
        .returning({ id: shelfEntries.id });
      rowId = entry.id;
    } else if (value.kind === "toggle") {
      const rows = await tx
        .update(shelfEntries)
        .set({ published: value.published, editor: actorStaffId })
        .where(eq(shelfEntries.id, value.id))
        .returning({ id: shelfEntries.id });
      if (!rows.length) return false;
      rowId = value.id;
    } else if (value.kind === "review") {
      const rows = await tx
        .update(guestReviews)
        .set({ status: value.status })
        .where(eq(guestReviews.id, value.id))
        .returning({ id: guestReviews.id });
      if (!rows.length) return false;
      rowId = value.id;
    } else if (value.kind === "profile") {
      const { staffId, alias, style, portrait, published } = value;
      const [gm] = await tx
        .select({ id: staff.id })
        .from(staff)
        .innerJoin(staffRoles, eq(staffRoles.staffId, staff.id))
        .where(and(eq(staff.id, staffId), eq(staff.active, true), eq(staffRoles.role, "gm")));
      if (!gm) return false;
      const [row] = await tx
        .insert(dmProfiles)
        .values({ staffId, alias, style, portrait, published })
        .onConflictDoUpdate({ target: dmProfiles.staffId, set: { alias, style, portrait, published } })
        .returning({ id: dmProfiles.id });
      rowId = row.id;
    } else {
      const { profileId, scenarioId, favorite, comment, remove } = value;
      if (remove)
        await tx.delete(dmScripts).where(and(eq(dmScripts.profileId, profileId), eq(dmScripts.scenarioId, scenarioId)));
      else
        await tx
          .insert(dmScripts)
          .values({ profileId, scenarioId, favorite, comment })
          .onConflictDoUpdate({ target: [dmScripts.profileId, dmScripts.scenarioId], set: { favorite, comment } });
      rowId = profileId;
    }
    await tx.insert(auditLog).values({
      actorStaffId,
      source: "portal",
      tableName: {
        entry: "shelf_entries",
        toggle: "shelf_entries",
        figures: "venue_figures",
        review: "guest_reviews",
        profile: "dm_profiles",
        script: "dm_scripts",
      }[value.kind],
      rowId,
      action: value.kind === "review" ? value.status : value.kind === "script" && value.remove ? "remove" : "save",
    });
    return true;
  });
}
