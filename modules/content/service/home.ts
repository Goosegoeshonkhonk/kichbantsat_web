import { fontSettings } from "./fonts";
import type { HomeData, ScenarioCard } from "@/contracts/content";
import { withService } from "@/db/client";
import {
  getActiveLocationWithScenarios,
  getPublishedScenario,
  getSiteSettings,
  listActiveLocations,
  listScenariosWithGenres,
  type ScenarioRow,
} from "../repo/scenarios";

export type { ScenarioRow };

const toCard = (r: ScenarioRow): ScenarioCard => ({
  slug: r.slug,
  name: r.name,
  lede: r.lede,
  badge: r.badge,
  coverUrl: r.coverUrl,
  sceneEffect: r.sceneEffect,
  coverAlt: r.coverAlt,
  metaTitle: r.metaTitle,
  metaDescription: r.metaDescription,
  priceDay: r.priceDay,
  priceNight: r.priceNight,
  playersMin: r.playersMin,
  playersMax: r.playersMax,
  durationMin: r.durationMin,
  durationMax: r.durationMax,
  genres: r.genres,
});

/**
 * Pure: only published scenarios reach the guest site, sorted by Vietnamese name; the featured
 * scenario is shown only if it is one of them.
 */
export function selectHome(rows: ScenarioRow[], featuredId: string | null): Pick<HomeData, "featured" | "scenarios"> {
  const published = rows
    .filter((r) => r.status === "published")
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  const scenarios = published.map(toCard);
  const featuredIndex = featuredId ? published.findIndex((r) => r.id === featuredId) : -1;
  return { scenarios, featured: featuredIndex >= 0 ? scenarios[featuredIndex] : null };
}

/**
 * Public page data. Uses withService (no RLS) because the home page is public and selectHome
 * filters to published content itself. Not cached here: modules may not import next/*; the app
 * wraps it with 'use cache' (app/(khach)/home-data.ts).
 */
export async function getHomeData(): Promise<HomeData> {
  return withService(async (tx) => {
    // One transaction runs its queries one after another, so no Promise.all here.
    const rows = await listScenariosWithGenres(tx);
    const site = await getSiteSettings(tx);
    return {
      ...selectHome(rows, site?.featuredScenarioId ?? null),
      fonts: await fontSettings(tx),
      venue: { hotline: site?.hotline ?? "", openingHours: site?.openingHours ?? "" },
    };
  });
}

export async function getPublicScenarios(): Promise<ScenarioCard[]> {
  return withService(async (tx) => (await listScenariosWithGenres(tx)).filter((row) => row.status === "published").map(toCard));
}

export async function getPublicScenario(slug: string) {
  return withService(async (tx) => {
    const scenario = await getPublishedScenario(tx, slug);
    if (!scenario) return null;
    return {
      ...toCard(scenario),
      description: scenario.description,
      ageMin: scenario.ageMin,
      difficulty: scenario.difficulty,
      horror: scenario.horror,
      locations: scenario.locations,
    };
  });
}

export async function getPublicLocations() {
  return withService(async (tx) => listActiveLocations(tx));
}

export async function getPublicLocation(slug: string) {
  return withService(async (tx) => {
    const location = await getActiveLocationWithScenarios(tx, slug);
    if (!location) return null;
    return { ...location, scenarios: location.scenarios.map((row) => toCard({ ...row, status: "published" })) };
  });
}
