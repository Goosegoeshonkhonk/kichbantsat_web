import { sql } from "drizzle-orm";
import { bigserial, boolean, check, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { staff } from "./staff";

export const AUDIT_SOURCES = ["portal", "bot", "sheet", "cron", "system"] as const;
export const OUTBOX_STATUSES = ["pending", "processing", "done", "failed", "dead"] as const;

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
    dedupeKey: text("dedupe_key").unique(),
    status: text("status", { enum: OUTBOX_STATUSES }).notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
    claimToken: uuid("claim_token"),
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("outbox_events_status_check", sql`${t.status} in ('pending', 'processing', 'done', 'failed', 'dead')`),
    index("outbox_events_status_run_at_idx").on(t.status, t.runAt),
    index("outbox_events_status_lease_until_idx").on(t.status, t.leaseUntil),
  ],
).enableRLS();

export const AUTOMATION_GROUPS = ["customer", "staff", "admin"] as const;
export const NOTIFICATION_CHANNELS = ["sms", "telegram"] as const;
export const NOTIFICATION_STATUSES = ["sent", "failed", "skipped"] as const;

export const automations = pgTable("automations", {
  key: text("key").primaryKey(),
  group: text("group", { enum: AUTOMATION_GROUPS }).notNull(),
  trigger: text("trigger").notNull(),
  channelPriority: jsonb("channel_priority").$type<string[]>().notNull().default([]),
  template: text("template").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by").references(() => staff.id, { onDelete: "set null" }),
}).enableRLS();

export const notificationsLog = pgTable("notifications_log", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  automationKey: text("automation_key").notNull().references(() => automations.key, { onDelete: "restrict" }),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  eventId: text("event_id").notNull(),
  channel: text("channel", { enum: NOTIFICATION_CHANNELS }).notNull(),
  status: text("status", { enum: NOTIFICATION_STATUSES }).notNull(),
  attempts: integer("attempts").notNull().default(1),
  providerMessageId: text("provider_message_id"),
  providerStatus: text("provider_status"),
  lastError: text("last_error"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("notifications_log_target_type_check", sql`${t.targetType} in ('booking', 'staff', 'slot')`),
  check("notifications_log_status_check", sql`${t.status} in ('sent', 'failed', 'skipped')`),
  uniqueIndex("notifications_log_idempotency_unique").on(t.automationKey, t.targetType, t.targetId, t.eventId, t.channel),
  index("notifications_log_created_at_idx").on(t.createdAt),
]).enableRLS();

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
