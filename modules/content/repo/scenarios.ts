import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { genres, locations, scenarioGenres, scenarioLocations, scenarios, siteSettings } from "@/db/schema";

export type ScenarioRow = {
  id: string;
  slug: string;
  name: string;
  lede: string | null;
  badge: string | null;
  coverUrl: string | null;
  sceneEffect?: string | null;
  coverAlt?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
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
      status: scenarios.status,
      name: scenarios.name,
      lede: scenarios.lede,
      badge: scenarios.badge,
      coverUrl: scenarios.coverUrl,
      sceneEffect: scenarios.sceneEffect,
      coverAlt: scenarios.coverAlt,
      metaTitle: scenarios.metaTitle,
      metaDescription: scenarios.metaDescription,
      priceDay: scenarios.priceDay,
      priceNight: scenarios.priceNight,
      playersMin: scenarios.playersMin,
      playersMax: scenarios.playersMax,
      durationMin: scenarios.durationMin,
      durationMax: scenarios.durationMax,
      genres: sql<string[]>`coalesce(array_agg(${genres.name} order by ${genres.name}) filter (where ${genres.name} is not null), '{}')`,
    })
    .from(scenarios)
    .leftJoin(scenarioGenres, eq(scenarioGenres.scenarioId, scenarios.id))
    .leftJoin(genres, eq(genres.id, scenarioGenres.genreId))
    .groupBy(scenarios.id);
}

export async function getPublishedScenario(tx: Db, slug: string) {
  const [scenario] = await tx
    .select({
      id: scenarios.id,
      slug: scenarios.slug,
      status: scenarios.status,
      name: scenarios.name,
      lede: scenarios.lede,
      description: scenarios.description,
      badge: scenarios.badge,
      coverUrl: scenarios.coverUrl,
      sceneEffect: scenarios.sceneEffect,
      coverAlt: scenarios.coverAlt,
      metaTitle: scenarios.metaTitle,
      metaDescription: scenarios.metaDescription,
      ageMin: scenarios.ageMin,
      difficulty: scenarios.difficulty,
      horror: scenarios.horror,
      priceDay: scenarios.priceDay,
      priceNight: scenarios.priceNight,
      playersMin: scenarios.playersMin,
      playersMax: scenarios.playersMax,
      durationMin: scenarios.durationMin,
      durationMax: scenarios.durationMax,
      genres: sql<string[]>`coalesce(array_agg(${genres.name} order by ${genres.name}) filter (where ${genres.name} is not null), '{}')`,
    })
    .from(scenarios)
    .leftJoin(scenarioGenres, eq(scenarioGenres.scenarioId, scenarios.id))
    .leftJoin(genres, eq(genres.id, scenarioGenres.genreId))
    .where(and(eq(scenarios.slug, slug), eq(scenarios.status, "published")))
    .groupBy(scenarios.id);

  if (!scenario) return null;
  const supportedAt = await tx
    .select({
      city: locations.city,
      name: locations.name,
      slug: locations.slug,
      address: locations.address,
      phone: locations.phone,
      openingHours: locations.openingHours,
      mapUrl: locations.mapUrl,
      metaTitle: locations.metaTitle,
      metaDescription: locations.metaDescription,
      npcAvailable: locations.npcAvailable,
      costumeAvailable: locations.costumeAvailable,
    })
    .from(scenarioLocations)
    .innerJoin(locations, eq(locations.id, scenarioLocations.locationId))
    .where(and(eq(scenarioLocations.scenarioId, scenario.id), eq(locations.active, true)))
    .orderBy(asc(locations.city), asc(locations.name));

  return { ...scenario, locations: supportedAt };
}

export function listActiveLocations(tx: Db) {
  return tx
    .select({
      city: locations.city,
      name: locations.name,
      slug: locations.slug,
      address: locations.address,
      phone: locations.phone,
      openingHours: locations.openingHours,
      mapUrl: locations.mapUrl,
      metaTitle: locations.metaTitle,
      metaDescription: locations.metaDescription,
      npcAvailable: locations.npcAvailable,
      costumeAvailable: locations.costumeAvailable,
    })
    .from(locations)
    .where(eq(locations.active, true))
    .orderBy(asc(locations.city), asc(locations.name));
}

export async function getActiveLocationWithScenarios(tx: Db, slug: string) {
  const [location] = await tx
    .select({
      id: locations.id,
      city: locations.city,
      name: locations.name,
      slug: locations.slug,
      address: locations.address,
      phone: locations.phone,
      openingHours: locations.openingHours,
      mapUrl: locations.mapUrl,
      metaTitle: locations.metaTitle,
      metaDescription: locations.metaDescription,
      npcAvailable: locations.npcAvailable,
      costumeAvailable: locations.costumeAvailable,
    })
    .from(locations)
    .where(and(eq(locations.slug, slug), eq(locations.active, true)));

  if (!location) return null;
  const scripts = await tx
    .select({
      id: scenarios.id,
      slug: scenarios.slug,
      name: scenarios.name,
      lede: scenarios.lede,
      badge: scenarios.badge,
      coverUrl: scenarios.coverUrl,
      sceneEffect: scenarios.sceneEffect,
      coverAlt: scenarios.coverAlt,
      metaTitle: scenarios.metaTitle,
      metaDescription: scenarios.metaDescription,
      priceDay: scenarios.priceDay,
      priceNight: scenarios.priceNight,
      playersMin: scenarios.playersMin,
      playersMax: scenarios.playersMax,
      durationMin: scenarios.durationMin,
      durationMax: scenarios.durationMax,
      genres: sql<string[]>`coalesce(array_agg(${genres.name} order by ${genres.name}) filter (where ${genres.name} is not null), '{}')`,
    })
    .from(scenarioLocations)
    .innerJoin(scenarios, eq(scenarios.id, scenarioLocations.scenarioId))
    .leftJoin(scenarioGenres, eq(scenarioGenres.scenarioId, scenarios.id))
    .leftJoin(genres, eq(genres.id, scenarioGenres.genreId))
    .where(and(eq(scenarioLocations.locationId, location.id), eq(scenarios.status, "published")))
    .groupBy(scenarios.id)
    .orderBy(asc(scenarios.name));

  return {
    city: location.city,
    name: location.name,
    slug: location.slug,
    address: location.address,
    phone: location.phone,
    openingHours: location.openingHours,
    mapUrl: location.mapUrl,
    metaTitle: location.metaTitle,
    metaDescription: location.metaDescription,
    npcAvailable: location.npcAvailable,
    costumeAvailable: location.costumeAvailable,
    scenarios: scripts,
  };
}

export async function getSiteSettings(tx: Db) {
  const [row] = await tx.select().from(siteSettings).where(eq(siteSettings.id, 1));
  return row ?? null;
}
