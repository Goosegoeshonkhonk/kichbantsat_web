import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { bookings } from "./booking";
import { scenarios } from "./scenarios";
import { staff } from "./staff";

export const dmProfiles = pgTable("dm_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  staffId: uuid("staff_id")
    .notNull()
    .unique()
    .references(() => staff.id),
  alias: text("alias").notNull(),
  portrait: text("portrait"),
  style: text("style").notNull(),
  published: boolean("published").notNull().default(false),
}).enableRLS();

export const dmScripts = pgTable(
  "dm_scripts",
  {
    profileId: uuid("profile_id")
      .notNull()
      .references(() => dmProfiles.id, { onDelete: "cascade" }),
    scenarioId: uuid("scenario_id")
      .notNull()
      .references(() => scenarios.id, { onDelete: "cascade" }),
    favorite: boolean("favorite").notNull().default(false),
    comment: text("comment").notNull(),
  },
  (t) => [primaryKey({ columns: [t.profileId, t.scenarioId] })],
).enableRLS();

export const guestReviews = pgTable(
  "guest_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .unique()
      .references(() => bookings.id),
    stars: integer("stars").notNull(),
    body: text("body").notNull(),
    dmProfileId: uuid("dm_profile_id").references(() => dmProfiles.id),
    dmStars: integer("dm_stars"),
    dmBody: text("dm_body"),
    status: text("status", { enum: ["pending", "published", "hidden"] })
      .notNull()
      .default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("review_stars", sql`${t.stars} between 1 and 5 and (${t.dmStars} is null or ${t.dmStars} between 1 and 5)`),
    check("review_status", sql`${t.status} in ('pending','published','hidden')`),
  ],
).enableRLS();

export const shelfEntries = pgTable(
  "shelf_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scenarioId: uuid("scenario_id")
      .notNull()
      .references(() => scenarios.id, { onDelete: "cascade" }),
    shelf: text("shelf", { enum: ["moi", "hot", "de"] }).notNull(),
    city: text("city"),
    priority: integer("priority").notNull().default(0),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    reason: text("reason").notNull(),
    published: boolean("published").notNull().default(false),
    editor: uuid("editor")
      .notNull()
      .references(() => staff.id),
  },
  (t) => [
    check("shelf_interval", sql`${t.endsAt} is null or ${t.endsAt} > ${t.startsAt}`),
    check("shelf_key", sql`${t.shelf} in ('moi','hot','de')`),
  ],
).enableRLS();

export const venueFigures = pgTable(
  "venue_figures",
  {
    id: integer("id").primaryKey().default(1),
    plays: integer("plays").notNull(),
    visits: integer("visits").notNull(),
    years: text("years").notNull(),
    published: boolean("published").notNull().default(false),
  },
  (t) => [check("venue_figures_singleton", sql`${t.id}=1 and ${t.plays} >= 0 and ${t.visits} >= 0`)],
).enableRLS();
