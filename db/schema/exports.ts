import { sql } from "drizzle-orm";
import { check, date, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { staff } from "./staff";

export const exportLogs = pgTable("export_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  entity: text("entity", { enum: ["bookings", "sessions"] }).notNull(),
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
