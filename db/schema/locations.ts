import { boolean, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const locations = pgTable("locations", {
  id: uuid("id").primaryKey().defaultRandom(),
  city: text("city").notNull(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  address: text("address").notNull().default(""),
  phone: text("phone"),
  openingHours: text("opening_hours"),
  mapUrl: text("map_url"),
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  fbPageId: text("fb_page_id"),
  zaloNumber: text("zalo_number"),
  npcAvailable: boolean("npc_available").notNull().default(false),
  costumeAvailable: boolean("costume_available").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const rooms = pgTable("rooms", {
  id: uuid("id").primaryKey().defaultRandom(),
  locationId: uuid("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "restrict" }),
  name: text("name").notNull(),
  capacity: integer("capacity").notNull(),
}).enableRLS();
