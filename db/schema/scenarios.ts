import { sql } from "drizzle-orm";
import { check, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { locations } from "./locations";

export const SCENARIO_STATUSES = ["draft", "published", "hidden"] as const;

export const genres = pgTable("genres", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
}).enableRLS();

// Money in integer dong, durations in minutes (plan Global Constraints).
export const scenarios = pgTable(
  "scenarios",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    lede: text("lede"),
    description: text("description"),
    badge: text("badge"),
    ageMin: integer("age_min"),
    difficulty: integer("difficulty").notNull(),
    horror: integer("horror").notNull().default(0),
    playersMin: integer("players_min").notNull(),
    playersMax: integer("players_max").notNull(),
    durationMin: integer("duration_min").notNull(),
    durationMax: integer("duration_max").notNull(),
    priceDay: integer("price_day").notNull(),
    priceNight: integer("price_night").notNull(),
    gmRate: integer("gm_rate").notNull().default(0),
    coverUrl: text("cover_url"),
    sceneEffect: text("scene_effect"),
    coverAlt: text("cover_alt").notNull().default(""),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    status: text("status", { enum: SCENARIO_STATUSES }).notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("scenarios_status_check", sql`${t.status} in ('draft', 'published', 'hidden')`),
    check("scenarios_players_check", sql`${t.playersMin} >= 1 and ${t.playersMin} <= ${t.playersMax}`),
    check("scenarios_duration_check", sql`${t.durationMin} > 0 and ${t.durationMin} <= ${t.durationMax}`),
    check("scenarios_price_check", sql`${t.priceDay} >= 0 and ${t.priceNight} >= 0 and ${t.gmRate} >= 0`),
    check("scenarios_difficulty_check", sql`${t.difficulty} between 1 and 7`),
    check("scenarios_horror_check", sql`${t.horror} between 0 and 5`),
  ],
).enableRLS();

export const scenarioGenres = pgTable(
  "scenario_genres",
  {
    scenarioId: uuid("scenario_id")
      .notNull()
      .references(() => scenarios.id, { onDelete: "cascade" }),
    genreId: uuid("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.scenarioId, t.genreId] })],
).enableRLS();

// Which scenario can be played at which facility (spec 5.1, decision 11 #7).
export const scenarioLocations = pgTable(
  "scenario_locations",
  {
    scenarioId: uuid("scenario_id")
      .notNull()
      .references(() => scenarios.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.scenarioId, t.locationId] })],
).enableRLS();

export const siteSettings = pgTable(
  "site_settings",
  {
    id: integer("id").primaryKey().default(1),
    featuredScenarioId: uuid("featured_scenario_id").references(() => scenarios.id, { onDelete: "set null" }),
    hotline: text("hotline"),
    openingHours: text("opening_hours"),
    messengerUrl: text("messenger_url"),
    zaloNumber: text("zalo_number"),
  },
  (t) => [check("site_settings_singleton_check", sql`${t.id} = 1`)],
).enableRLS();
