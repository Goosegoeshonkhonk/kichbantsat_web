import { inArray, sql } from "drizzle-orm";
import type { Db } from "../client";
import { genres, locations, scenarioGenres, scenarioLocations, scenarios, siteSettings } from "../schema";
import { SEED_GENRES, SEED_LOCATIONS, SEED_SCENARIO_LOCATIONS, SEED_SCENARIOS, SEED_SITE } from "./data";

/** The seed holds prototype data, so it may only touch the dev database unless told otherwise. */
export function assertSeedAllowed(env: Record<string, string | undefined>, argv: string[]): void {
  if (env.APP_ENV === "development" || argv.includes("--allow-prod")) return;
  throw new Error("Seed chỉ chạy trên database dev (APP_ENV=development). Muốn chạy nơi khác, thêm --allow-prod.");
}

/**
 * Inserts the prototype rows that are missing and never updates existing ones, so re-running it
 * cannot undo an admin's edits (a hidden scenario stays hidden, a changed price stays changed).
 */
export async function seedDev(tx: Db): Promise<void> {
  await tx.insert(locations).values(SEED_LOCATIONS).onConflictDoNothing();
  await tx.insert(genres).values(SEED_GENRES).onConflictDoNothing();
  await tx.insert(scenarios).values(SEED_SCENARIOS.map((s) => s.scenario)).onConflictDoNothing();

  const locationRows = await tx
    .select({ id: locations.id, slug: locations.slug })
    .from(locations)
    .where(inArray(locations.slug, SEED_LOCATIONS.map((l) => l.slug)));
  const genreRows = await tx
    .select({ id: genres.id, name: genres.name })
    .from(genres)
    .where(inArray(genres.slug, SEED_GENRES.map((g) => g.slug)));
  const scenarioRows = await tx
    .select({ id: scenarios.id, slug: scenarios.slug })
    .from(scenarios)
    .where(inArray(scenarios.slug, SEED_SCENARIOS.map((s) => s.scenario.slug)));

  const scenarioId = new Map(scenarioRows.map((r) => [r.slug, r.id]));
  const genreId = new Map(genreRows.map((r) => [r.name, r.id]));
  const locationId = new Map(locationRows.map((r) => [r.slug, r.id]));

  await tx
    .insert(scenarioGenres)
    .values(
      SEED_SCENARIOS.flatMap((s) =>
        s.genres.map((g) => ({ scenarioId: scenarioId.get(s.scenario.slug)!, genreId: genreId.get(g)! })),
      ),
    )
    .onConflictDoNothing();
  await tx
    .insert(scenarioLocations)
    .values(
      SEED_SCENARIO_LOCATIONS.map((p) => ({
        scenarioId: scenarioId.get(p.scenarioSlug)!,
        locationId: locationId.get(p.locationSlug)!,
      })),
    )
    .onConflictDoNothing();
  await tx
    .insert(siteSettings)
    .values({
      id: 1,
      featuredScenarioId: scenarioId.get(SEED_SITE.featuredSlug)!,
      hotline: SEED_SITE.hotline,
      openingHours: SEED_SITE.openingHours,
    })
    .onConflictDoNothing();
}

export async function seedCounts(tx: Db) {
  const [c] = await tx.execute<{ scenarios: number; links: number; genres: number; locations: number }>(sql`
    select (select count(*)::int from scenarios) as scenarios,
           (select count(*)::int from scenario_locations) as links,
           (select count(*)::int from genres) as genres,
           (select count(*)::int from locations) as locations`);
  return c;
}
