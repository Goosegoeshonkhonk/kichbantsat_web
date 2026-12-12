import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { staff } from "./staff";

export type MediaVariantPaths = { "480": string; "960": string; "1600": string };

export const media = pgTable("media", {
  id: uuid("id").primaryKey().defaultRandom(),
  originalName: text("original_name").notNull(),
  alt: text("alt").notNull().default(""),
  paths: jsonb("paths").$type<MediaVariantPaths>().notNull(),
  originalPath: text("original_path"),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  status: text("status", { enum: ["uploading", "uploaded", "ready"] }).notNull().default("uploading"),
  createdBy: uuid("created_by").notNull().references(() => staff.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("media_status_check", sql`${t.status} in ('uploading', 'uploaded', 'ready')`),
  check("media_dimensions_check", sql`${t.width} between 1 and 20000 and ${t.height} between 1 and 20000`),
  index("media_status_created_at_idx").on(t.status, t.createdAt),
]).enableRLS();
