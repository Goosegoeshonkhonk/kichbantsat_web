import { sql } from "drizzle-orm";
import { bigserial, check, date, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { locations } from "./locations";
import { staff } from "./staff";

export const exportLogs = pgTable("export_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  entity: text("entity", { enum: ["bookings", "sessions"] }).notNull(),
  locationId: uuid("location_id").references(() => locations.id, { onDelete: "set null" }),
  fromDate: date("from_date", { mode: "string" }).notNull(),
  toDate: date("to_date", { mode: "string" }).notNull(),
  rowCount: integer("row_count").notNull(),
  exportedBy: uuid("exported_by").notNull().references(() => staff.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("export_log_entity_check", sql`${t.entity} in ('bookings', 'sessions')`),
  check("export_log_range_check", sql`${t.fromDate} <= ${t.toDate}`),
  check("export_log_rows_check", sql`${t.rowCount} >= 0`),
  index("export_log_created_at_idx").on(t.createdAt),
]).enableRLS();

export const SHEET_SYNC_DIRECTIONS = ["inbound", "outbound"] as const;
export const SHEET_SYNC_STATUSES = ["applied", "delivered", "failed"] as const;

export const sheetSyncLogs = pgTable("sheet_sync_log", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  eventId: text("event_id").notNull(),
  direction: text("direction", { enum: SHEET_SYNC_DIRECTIONS }).notNull(),
  entity: text("entity", { enum: ["bookings", "sessions"] }).notNull(),
  entityId: text("entity_id"),
  status: text("status", { enum: SHEET_SYNC_STATUSES }).notNull(),
  attempts: integer("attempts").notNull().default(1),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("sheet_sync_log_direction_check", sql`${t.direction} in ('inbound', 'outbound')`),
  check("sheet_sync_log_entity_check", sql`${t.entity} in ('bookings', 'sessions')`),
  check("sheet_sync_log_status_check", sql`${t.status} in ('applied', 'delivered', 'failed')`),
  check("sheet_sync_log_attempts_check", sql`${t.attempts} >= 1`),
  uniqueIndex("sheet_sync_log_event_id_unique").on(t.eventId),
  index("sheet_sync_log_status_updated_idx").on(t.status, t.updatedAt),
]).enableRLS();
