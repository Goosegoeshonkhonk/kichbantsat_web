import { z } from "zod";
import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { type Db, withService } from "@/db/client";
import { auditLog, promotions, rankingIssues, locations, scenarios } from "@/db/schema";
import { CITY_OPTIONS } from "@/contracts/city";
import { parseVietnamLocalDateTime } from "../domain/validation";

const sqlTagLock = sql`select pg_advisory_xact_lock(hashtext('kbs:publish-cn'))`;
const sqlActiveOffer = sql`${promotions.startsAt} <= now() and now() < ${promotions.endsAt}`;
const sqlActiveChart = sql`${rankingIssues.startsAt} <= now() and now() < ${rankingIssues.endsAt}`;
const label = (max: number) => z.string().trim().min(1).max(max);
const picture = label(512).refine((value) => {
  if (/^\/(?:illustrations|covers)\/[\w/-]+\.(webp|png|jpe?g)$/i.test(value)) return true;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return (
    !!base &&
    value.startsWith(base + "/storage/v1/object/public/") &&
    /^https:\/\/[\w.-]+\/[\w/-]+\.(webp|png|jpe?g)$/i.test(value)
  );
});
const campaign = z.object({
  kind: z.enum(["banner", "popup"]),
  title: label(90),
  cta: label(32),
  href: label(300).regex(
    /^\/(?:kich-ban|dat-lich|co-so|ghep-keo|tin-tuc|tu-van|huong-dan-tan-thu|doi-ngu-dm|bang-xep-hang)(?:\/[\w-]+)?(?:\?[\w=&-]+)?$/,
  ),
  desktop: picture,
  mobile: picture,
  alt: label(150),
  city: z.union([z.enum(CITY_OPTIONS), z.literal("")]),
  locationId: z.union([z.uuid(), z.literal("")]),
  start: label(16),
  end: label(16),
  priority: z.coerce.number().int().min(0).max(999),
  days: z.coerce.number().int().min(7).max(90),
});
const periodSchema = z.enum(["day", "month", "quarter", "year"]);
type Period = z.infer<typeof periodSchema>;
const chart = z.object({
  kind: z.literal("cn"),
  period: periodSchema,
  date: z.string().regex(/^\d{4}-\d\d-\d\d$/),
  source: label(500)
    .url()
    .refine((v) => {
      try {
        const url = new URL(v);
        return url.protocol === "https:" && !url.username && !url.password;
      } catch {
        return false;
      }
    }),
  method: label(250),
  rows: label(30000),
});
const change = z.object({
  kind: z.enum(["offer-status", "cn-status"]),
  id: z.uuid(),
  state: z.enum(["show", "hide"]),
  rights: z.literal("on").optional(),
});
type Entry = (typeof rankingIssues.$inferSelect)["entries"][number];

function parseRows(rows: string) {
  const entries: Entry[] = [];
  for (const line of rows.split(/\r?\n/)) {
    const fields = line.split(/\t|\|/).map((f) => f.trim());
    const [number, original, slug] = fields;
    if (
      fields.length !== 3 ||
      !/^(?:[1-9]\d?|100)$/.test(number) ||
      !original ||
      original.length > 120 ||
      !slug ||
      entries.some((e) => e.rank === Number(number) || e.slug === slug || e.original === original)
    )
      return null;
    entries.push({ rank: Number(number), original, slug });
  }
  return entries.sort((a, b) => a.rank - b.rank);
}

function chinaWindow(date: string, period: Period) {
  const start = new Date(date + "T00:00:00Z");
  if (!Number.isFinite(+start) || start.toISOString().slice(0, 10) !== date) return null;
  if (period !== "day") start.setUTCDate(1);
  if (period === "quarter") start.setUTCMonth(Math.floor(start.getUTCMonth() / 3) * 3);
  if (period === "year") start.setUTCMonth(0);
  const end = new Date(start);
  if (period === "day") end.setUTCDate(start.getUTCDate() + 1);
  else end.setUTCMonth(start.getUTCMonth() + { month: 1, quarter: 3, year: 12 }[period]);
  return { startsAt: new Date(+start - 28800000), endsAt: new Date(+end - 28800000) };
}

function matchScripts(tx: Db, entries: Entry[]) {
  return tx
    .select({ slug: scenarios.slug, name: scenarios.name, coverUrl: scenarios.coverUrl })
    .from(scenarios)
    .where(
      and(
        eq(scenarios.status, "published"),
        inArray(
          scenarios.slug,
          entries.map((e) => e.slug),
        ),
      ),
    );
}

export function editorialAdmin() {
  return withService(async (tx) => ({
    offers: await tx.select().from(promotions).orderBy(desc(promotions.createdAt)),
    charts: await tx.select().from(rankingIssues).orderBy(desc(rankingIssues.createdAt)),
    branches: await tx
      .select({ id: locations.id, city: locations.city, name: locations.name })
      .from(locations)
      .where(eq(locations.active, true))
      .orderBy(locations.name),
    scripts: await tx
      .select({ slug: scenarios.slug, name: scenarios.name })
      .from(scenarios)
      .where(eq(scenarios.status, "published"))
      .orderBy(scenarios.name),
  }));
}

export function editEditorial(editor: string, raw: unknown) {
  const parsed = z.union([campaign, chart, change]).safeParse(raw);
  if (!parsed.success) return false;
  const data = parsed.data;
  return withService(async (tx) => {
    const audit = async (tableName: string, rowId: string, action: string) => {
      await tx.insert(auditLog).values({ actorStaffId: editor, source: "portal", tableName, rowId, action });
      return true;
    };
    if (data.kind === "cn") {
      const entries = parseRows(data.rows),
        window = chinaWindow(data.date, data.period);
      if (!entries || !window || (await matchScripts(tx, entries)).length !== entries.length) return false;
      const [draft] = await tx
        .insert(rankingIssues)
        .values({ editor, ...window, entries, source: data.source, method: data.method, period: data.period })
        .returning();
      return audit("ranking_issues", draft.id, "draft");
    }
    if ("state" in data) {
      const published = data.state === "show";
      if (data.kind === "offer-status") {
        const [updated] = await tx.update(promotions).set({ published }).where(eq(promotions.id, data.id)).returning();
        return !!updated && audit("promotions", data.id, data.state);
      }
      await tx.execute(sqlTagLock);
      const [issue] = await tx.select().from(rankingIssues).where(eq(rankingIssues.id, data.id));
      if (!issue) return false;
      if (published) {
        if (!data.rights || (await matchScripts(tx, issue.entries)).length !== issue.entries.length) return false;
        const old = await tx
          .update(rankingIssues)
          .set({ published: false })
          .where(
            and(
              eq(rankingIssues.period, issue.period),
              eq(rankingIssues.startsAt, issue.startsAt),
              eq(rankingIssues.published, true),
            ),
          )
          .returning();
        for (const replaced of old) await audit("ranking_issues", replaced.id, "replace");
      }
      await tx.update(rankingIssues).set({ published }).where(eq(rankingIssues.id, data.id));
      return audit("ranking_issues", data.id, data.state);
    }
    const { start, end, city, locationId, ...fields } = data;
    const startsAt = parseVietnamLocalDateTime(start),
      endsAt = parseVietnamLocalDateTime(end);
    if (!startsAt || !endsAt || startsAt >= endsAt) return false;
    if (locationId) {
      const [branch] = await tx
        .select()
        .from(locations)
        .where(and(eq(locations.active, true), eq(locations.id, locationId)));
      if (!branch || branch.city !== city) return false;
    }
    const [draft] = await tx
      .insert(promotions)
      .values({ ...fields, editor, startsAt, endsAt, city: city || null, locationId: locationId || null })
      .returning();
    return audit("promotions", draft.id, "draft");
  });
}

export function currentOffer(city: string | null, branch?: string) {
  return withService(async (tx) => {
    const [row] = await tx
      .select({ offer: promotions })
      .from(promotions)
      .leftJoin(locations, eq(promotions.locationId, locations.id))
      .where(
        and(
          eq(promotions.published, true),
          sqlActiveOffer,
          or(isNull(promotions.city), city ? eq(promotions.city, city) : undefined),
          branch ? and(eq(locations.slug, branch), eq(locations.active, true)) : isNull(promotions.locationId),
        ),
      )
      .orderBy(desc(promotions.priority), desc(promotions.createdAt), promotions.id)
      .limit(1);
    return row?.offer;
  });
}

export async function chinaInPeriod(tx: Db, period: Period) {
  const [issue] = await tx
    .select()
    .from(rankingIssues)
    .where(and(eq(rankingIssues.period, period), eq(rankingIssues.published, true), sqlActiveChart));
  if (!issue) return null;
  const matches = await matchScripts(tx, issue.entries);
  const rows = issue.entries.flatMap((e) => {
    const script = matches.find((s) => s.slug === e.slug);
    return script ? [{ ...script, rank: e.rank, original: e.original }] : [];
  });
  return rows.length
    ? { rows, source: issue.source, method: issue.method, startsAt: issue.startsAt, endsAt: issue.endsAt }
    : null;
}
export function chinaRanking(period: Period) {
  return withService((tx) => chinaInPeriod(tx, period));
}
