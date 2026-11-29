import { sql } from "drizzle-orm";
import { bigserial, check, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { staff } from "./staff";

export const AUDIT_SOURCES = ["portal", "bot", "sheet", "cron", "system"] as const;
export const OUTBOX_STATUSES = ["pending", "done", "failed", "dead"] as const;

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    actorStaffId: uuid("actor_staff_id").references(() => staff.id, { onDelete: "set null" }),
    source: text("source", { enum: AUDIT_SOURCES }).notNull(),
    tableName: text("table_name").notNull(),
    rowId: text("row_id"),
    action: text("action").notNull(),
    before: jsonb("before"),
    after: jsonb("after"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("audit_log_source_check", sql`${t.source} in ('portal', 'bot', 'sheet', 'cron', 'system')`)],
).enableRLS();

export const outboxEvents = pgTable(
  "outbox_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    type: text("type").notNull(),
    payload: jsonb("payload").notNull().default({}),
    status: text("status", { enum: OUTBOX_STATUSES }).notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("outbox_events_status_check", sql`${t.status} in ('pending', 'done', 'failed', 'dead')`),
    index("outbox_events_status_run_at_idx").on(t.status, t.runAt),
  ],
).enableRLS();

export const loginAttempts = pgTable("login_attempts", {
  emailHash: text("email_hash").primaryKey(),
  failedCount: integer("failed_count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
}).enableRLS();

export const systemHeartbeat = pgTable("system_heartbeat", {
  key: text("key").primaryKey(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();
