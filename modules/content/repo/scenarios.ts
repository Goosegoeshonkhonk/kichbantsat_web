import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { genres, scenarioGenres, scenarios, siteSettings } from "@/db/schema";

export type ScenarioRow = {
  id: string;
  slug: string;
  name: string;
  lede: string | null;
  badge: string | null;
  coverUrl: string | null;
  priceDay: number;
  priceNight: number;
  playersMin: number;
  playersMax: number;
  durationMin: number;
  durationMax: number;
  status: "draft" | "published" | "hidden";
  genres: string[];
};

/** Every scenario, whatever its status, with its genre names. Callers decide what to show. */
export function listScenariosWithGenres(tx: Db): Promise<ScenarioRow[]> {
  return tx
    .select({
      id: scenarios.id,
      slug: scenarios.slug,
      name: scenarios.name,
      lede: scenarios.lede,
      badge: scenarios.badge,
      coverUrl: scenarios.coverUrl,
      priceDay: scenarios.priceDay,
      priceNight: scenarios.priceNight,
      playersMin: scenarios.playersMin,
      playersMax: scenarios.playersMax,
      durationMin: scenarios.durationMin,
      durationMax: scenarios.durationMax,
      status: scenarios.status,
      genres: sql<string[]>`coalesce(array_agg(${genres.name} order by ${genres.name}) filter (where ${genres.name} is not null), '{}')`,
    })
    .from(scenarios)
    .leftJoin(scenarioGenres, eq(scenarioGenres.scenarioId, scenarios.id))
    .leftJoin(genres, eq(genres.id, scenarioGenres.genreId))
    .groupBy(scenarios.id);
}

export async function getSiteSettings(tx: Db) {
  const [row] = await tx.select().from(siteSettings).where(eq(siteSettings.id, 1));
  return row ?? null;
}
