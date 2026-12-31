import { chinaInPeriod } from "./editorial";
import { and, desc, eq, sql, isNull, or } from "drizzle-orm";
import { guidesQuery } from "./community";
import { withService } from "@/db/client";
import { isPreviewSiteUrl } from "@/lib/preview-site";
import { bookings, guestReviews, shelfEntries, venueFigures, locations, scenarioLocations, scenarios, sessions, slots } from "@/db/schema";

export function discoveryData(city: string | null, period: "day" | "month" | "quarter" | "year" = "month") {
  return withService(async (tx) => {
    const branches = await tx
      .select({ slug: locations.slug, name: locations.name, city: locations.city })
      .from(locations)
      .where(and(eq(locations.active, true), city ? eq(locations.city, city) : undefined))
      .orderBy(locations.name);
    const links = await tx
      .select({ branch: locations.slug, slug: scenarios.slug })
      .from(scenarioLocations)
      .innerJoin(scenarios, eq(scenarios.id, scenarioLocations.scenarioId))
      .innerJoin(locations, eq(locations.id, scenarioLocations.locationId))
      .where(
        and(eq(locations.active, true), eq(scenarios.status, "published"), city ? eq(locations.city, city) : undefined),
      );
    const scripts = await tx
      .select({
        slug: scenarios.slug,
        ageMin: scenarios.ageMin,
        difficulty: scenarios.difficulty,
        horror: scenarios.horror,
      })
      .from(scenarios)
      .where(eq(scenarios.status, "published"))
      .orderBy(desc(scenarios.createdAt), scenarios.slug);
    const entries = await tx
      .select({ slug: scenarios.slug, key: shelfEntries.shelf, reason: shelfEntries.reason })
      .from(shelfEntries)
      .innerJoin(scenarios, eq(scenarios.id, shelfEntries.scenarioId))
      .where(
        and(
          eq(shelfEntries.published, true),
          eq(scenarios.status, "published"),
          or(isNull(shelfEntries.city), city ? eq(shelfEntries.city, city) : undefined),
          sql`${shelfEntries.startsAt} <= now() and (${shelfEntries.endsAt} is null or ${shelfEntries.endsAt} > now())`,
        ),
      )
      .orderBy(
        sql`${shelfEntries.city} is null`,
        desc(shelfEntries.priority),
        desc(shelfEntries.startsAt),
        scenarios.slug,
        shelfEntries.id,
      );
    // Preview defaults disappear permanently for a shelf once an editor configures it.
    if (isPreviewSiteUrl()) {
      const configured = await tx.selectDistinct({shelf:shelfEntries.shelf}).from(shelfEntries);
      const defaults = {moi:["vu-nha-quan","thong-bao-tim-nguoi"],hot:["nien-luan","thuoc-duoc-den"],de:["100-cach-chet-cua-nguoi-yeu-cu"]};
      for (const key of ["moi","hot","de"] as const) {
        if (!configured.some(row=>row.shelf===key))
          for (const slug of defaults[key]) if (scripts.some(s=>s.slug===slug)) entries.push({key,slug,reason:""});
      }
    }
    const [figures] = await tx.select().from(venueFigures).where(eq(venueFigures.published, true));
    // One review at most per booking. Count sessions once even for multiple groups.
    const count = sql<number>`count(distinct ${sessions.id})::integer`;
    const players = sql<number>`coalesce(sum(${bookings.playerCount}), 0)::integer`;
    const positive = sql<number>`count(${guestReviews.id})::integer`;
    const ranking = await tx
      .select({ slug: scenarios.slug, name: scenarios.name, coverUrl: scenarios.coverUrl, count, players, positive })
      .from(sessions)
      .innerJoin(slots, eq(slots.id, sessions.slotId))
      .leftJoin(bookings, and(
        eq(bookings.slotId, slots.id), eq(bookings.scenarioId, slots.scenarioId),
        eq(bookings.status, "confirmed"),
        sql`${bookings.consentTextVersion} not like 'demo-v2:%' and ${bookings.consentTextVersion} <> 'preview-v1'`,
      ))
      .leftJoin(guestReviews, and(
        eq(guestReviews.bookingId, bookings.id), eq(guestReviews.status, "published"),
        sql`${guestReviews.stars} >= 4`,
      ))
      .innerJoin(scenarios, eq(slots.scenarioId, scenarios.id))
      .where(
        and(
          eq(scenarios.status, "published"),
          sql`${slots.endAt} <= now() and ${slots.endAt} >= (date_trunc(${period},now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh')`,
        ),
      )
      .groupBy(scenarios.id)
      .having(sql`count(${bookings.id}) > 0`)
      .orderBy(desc(count), scenarios.slug);
    return { branches, links, scripts, ranking, entries, figures };
  });
}

/** Availability of canonical public directories, independent of a visitor's filters. */
export function communityIndex() {
  return withService(async (tx) => {
    const guides = await guidesQuery(tx);
    const [played] = await tx
      .select({ id: sessions.id })
      .from(sessions)
      .innerJoin(slots, eq(slots.id, sessions.slotId))
      .innerJoin(scenarios, eq(slots.scenarioId, scenarios.id))
      .where(
        and(
          eq(scenarios.status, "published"),
          sql`${slots.endAt} <= now() and ${slots.endAt} >= (date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh')`,
        ),
      )
      .limit(1);
    const [available] = await tx
      .select({ id: slots.id })
      .from(slots)
      .innerJoin(locations, eq(locations.id, slots.locationId))
      .innerJoin(scenarioLocations, eq(scenarioLocations.locationId, locations.id))
      .innerJoin(scenarios, eq(scenarioLocations.scenarioId, scenarios.id))
      .where(
        and(
          eq(locations.active, true),
          eq(scenarios.status, "published"),
          eq(slots.status, "open"),
          or(isNull(slots.scenarioId), eq(slots.scenarioId, scenarios.id)),
          sql`${slots.startAt} > now() + interval '30 minutes' and ${slots.startAt} <= now() + interval '14 days'`,
          sql`${slots.endAt} - ${slots.startAt} >= ${scenarios.durationMax} * interval '1 minute'`,
          sql`least(${slots.seatsMax}, ${scenarios.playersMax}) > 1`,
          sql`(${slots.seatsHeld} = 0 or exists (select 1 from bookings b where b.slot_id = ${slots.id} and b.is_match and b.status <> 'cancelled'))`,
          sql`${slots.seatsMax} >= ${scenarios.playersMin} and ${slots.seatsHeld} < least(${slots.seatsMax}, ${scenarios.playersMax})`,
          sql`not exists (select 1 from ${sessions} where ${sessions.slotId} = ${slots.id})`,
        ),
      )
      .limit(1);
    return {
      profileIds: [...new Set(guides.map((g) => g.id))],
      "doi-ngu-dm": !!guides.length,
      "bang-xep-hang": !!played || !!(await chinaInPeriod(tx, "month")),
      "ghep-keo": !!available,
    };
  });
}
