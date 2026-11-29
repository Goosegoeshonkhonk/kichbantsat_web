import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { withService } from "../client";
import { genres, locations, scenarioGenres, scenarioLocations, scenarios, siteSettings } from "../schema";
import { SEED_GENRES, SEED_LOCATIONS, SEED_SCENARIO_LOCATIONS, SEED_SCENARIOS, SEED_SITE } from "./data";

config({ path: ".env.local", quiet: true });

// Idempotent: every row is upserted by its natural key, so running it twice changes nothing.
async function main() {
  const counts = await withService(async (tx) => {
    const locationRows = await tx
      .insert(locations)
      .values(SEED_LOCATIONS)
      .onConflictDoUpdate({
        target: locations.slug,
        set: { city: sql`excluded.city`, name: sql`excluded.name` },
      })
      .returning({ id: locations.id, slug: locations.slug });

    const genreRows = await tx
      .insert(genres)
      .values(SEED_GENRES)
      .onConflictDoUpdate({ target: genres.slug, set: { name: sql`excluded.name` } })
      .returning({ id: genres.id, name: genres.name });

    const scenarioRows = await tx
      .insert(scenarios)
      .values(SEED_SCENARIOS.map((s) => s.scenario))
      .onConflictDoUpdate({
        target: scenarios.slug,
        set: {
          name: sql`excluded.name`,
          lede: sql`excluded.lede`,
          badge: sql`excluded.badge`,
          ageMin: sql`excluded.age_min`,
          difficulty: sql`excluded.difficulty`,
          horror: sql`excluded.horror`,
          playersMin: sql`excluded.players_min`,
          playersMax: sql`excluded.players_max`,
          durationMin: sql`excluded.duration_min`,
          durationMax: sql`excluded.duration_max`,
          priceDay: sql`excluded.price_day`,
          priceNight: sql`excluded.price_night`,
          gmRate: sql`excluded.gm_rate`,
          coverUrl: sql`excluded.cover_url`,
          status: sql`excluded.status`,
          updatedAt: sql`now()`,
        },
      })
      .returning({ id: scenarios.id, slug: scenarios.slug });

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

    const site = {
      featuredScenarioId: scenarioId.get(SEED_SITE.featuredSlug)!,
      hotline: SEED_SITE.hotline,
      openingHours: SEED_SITE.openingHours,
    };
    await tx.insert(siteSettings).values({ id: 1, ...site }).onConflictDoUpdate({ target: siteSettings.id, set: site });

    const [c] = await tx.execute<{ scenarios: number; links: number; genres: number; locations: number }>(sql`
      select (select count(*)::int from scenarios) as scenarios,
             (select count(*)::int from scenario_locations) as links,
             (select count(*)::int from genres) as genres,
             (select count(*)::int from locations) as locations`);
    return c;
  });
  console.log("seeded:", counts);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
