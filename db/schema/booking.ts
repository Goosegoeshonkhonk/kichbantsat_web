import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { locations, rooms } from "./locations";
import { scenarios } from "./scenarios";
import { staff } from "./staff";

export const SLOT_STATUSES = ["open", "closed"] as const;
export const BOOKING_STATUSES = ["awaiting_contact", "confirmed", "cancelled"] as const;

export const slotTemplates = pgTable(
  "slot_templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    locationId: uuid("location_id").notNull().references(() => locations.id, { onDelete: "restrict" }),
    roomId: uuid("room_id").references(() => rooms.id, { onDelete: "set null" }),
    scenarioId: uuid("scenario_id").references(() => scenarios.id, { onDelete: "set null" }),
    weekday: integer("weekday").notNull(),
    startTime: text("start_time").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    seatsMax: integer("seats_max").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("slot_templates_weekday_check", sql`${t.weekday} between 0 and 6`),
    check("slot_templates_time_check", sql`${t.startTime} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
    check("slot_templates_duration_check", sql`${t.durationMinutes} between 30 and 480`),
    check("slot_templates_capacity_check", sql`${t.seatsMax} between 1 and 20`),
  ],
).enableRLS();

export const slots = pgTable(
  "slots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    locationId: uuid("location_id").notNull().references(() => locations.id, { onDelete: "restrict" }),
    roomId: uuid("room_id").references(() => rooms.id, { onDelete: "set null" }),
    scenarioId: uuid("scenario_id").references(() => scenarios.id, { onDelete: "set null" }),
    templateId: uuid("template_id").references(() => slotTemplates.id, { onDelete: "set null" }),
    assignedStaffId: uuid("assigned_staff_id").references(() => staff.id, { onDelete: "set null" }),
    matchClosed: boolean("match_closed").notNull().default(false),
    matchNote: text("match_note").notNull().default(""),
    groupChatUrl: text("group_chat_url"),
    scenarioConfirmed: boolean("scenario_confirmed").notNull().default(false),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    seatsMax: integer("seats_max").notNull(),
    seatsHeld: integer("seats_held").notNull().default(0),
    status: text("status", { enum: SLOT_STATUSES }).notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("slots_status_check", sql`${t.status} in ('open', 'closed')`),
    check("slots_capacity_check", sql`${t.seatsMax} >= 1 and ${t.seatsHeld} >= 0 and ${t.seatsHeld} <= ${t.seatsMax}`),
    check("slots_time_check", sql`${t.endAt} > ${t.startAt}`),
    check("slots_group_chat_url_check", sql`${t.groupChatUrl} is null or (${t.groupChatUrl} ~ '^https://' and length(${t.groupChatUrl}) <= 2000)`),
    index("slots_location_start_idx").on(t.locationId, t.startAt),
    uniqueIndex("slots_template_start_unique").on(t.templateId, t.startAt).where(sql`${t.templateId} is not null`),
  ],
).enableRLS();

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    slotId: uuid("slot_id").notNull().references(() => slots.id, { onDelete: "restrict" }),
    scenarioId: uuid("scenario_id").notNull().references(() => scenarios.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    contactChannel: text("contact_channel").notNull().default("phone"),
    phone: text("phone").notNull(),
    isMatch: boolean("is_match").notNull().default(false),
    firstTime: boolean("first_time").notNull().default(false),
    requestedDmId: uuid("requested_dm_id").references(() => staff.id, { onDelete: "restrict" }),
    internalNote: text("internal_note").notNull().default(""),
    playerCount: integer("player_count").notNull(),
    npcRequested: boolean("npc_requested").notNull().default(false),
    costumeRequested: boolean("costume_requested").notNull().default(false),
    status: text("status", { enum: BOOKING_STATUSES }).notNull().default("awaiting_contact"),
    depositExempt: boolean("deposit_exempt").notNull().default(false),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
    consentTextVersion: text("consent_text_version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("bookings_phone_check", sql`(${t.phone} ~ '^0[0-9]{9}$' and ${t.contactChannel} in ('phone','zalo')) or (${t.contactChannel}='messenger' and ${t.phone} ~ '^https://www[.]facebook[.]com/([a-z0-9.]{3,80}|profile[.]php[?]id=[0-9]{5,25})$') or (${t.contactChannel}='email' and length(${t.phone})<=140 and ${t.phone} ~ '^[a-zA-Z0-9][^@[:space:]]*@[^@[:space:]]+[.][^@[:space:]]+$')`),
    check("bookings_internal_note_length_check", sql`length(${t.internalNote}) <= 2000`),
    check("bookings_player_count_check", sql`${t.playerCount} >= 1`),
    check("bookings_status_check", sql`${t.status} in ('awaiting_contact', 'confirmed', 'cancelled')`),
    index("bookings_code_idx").on(t.code),
    index("bookings_phone_idx").on(t.phone),
    index("bookings_slot_status_idx").on(t.slotId, t.status),
  ],
).enableRLS();

export const PAYMENT_METHODS = ["cash", "transfer", "other"] as const;

export const bookingPayments = pgTable(
  "booking_payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "restrict" }),
    amount: integer("amount").notNull(),
    method: text("method", { enum: PAYMENT_METHODS }).notNull(),
    note: text("note").notNull().default(""),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    recordedBy: uuid("recorded_by").notNull().references(() => staff.id, { onDelete: "restrict" }),
  },
  (t) => [check("booking_payments_amount_check", sql`${t.amount} > 0`), check("booking_payments_method_check", sql`${t.method} in ('cash', 'transfer', 'other')`), index("booking_payments_booking_idx").on(t.bookingId, t.receivedAt)],
).enableRLS();

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slotId: uuid("slot_id").notNull().references(() => slots.id, { onDelete: "restrict" }).unique(),
    code: text("code").notNull().unique(),
    exportedAt: timestamp("exported_at", { withTimezone: true }).notNull().defaultNow(),
    exportedBy: uuid("exported_by").notNull().references(() => staff.id, { onDelete: "restrict" }),
  },
).enableRLS();

export const bookingAccessTokens = pgTable(
  "booking_access_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    canManageMatch: boolean("can_manage_match").notNull().default(false),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("booking_access_tokens_booking_id_idx").on(t.bookingId)],
).enableRLS();

export const bookingLookupLimits = pgTable("booking_lookup_limits", {
  key: text("key").primaryKey(),
  attempts: integer("attempts").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const bookingSubmitLimits = pgTable("booking_submit_limits", {
  key: text("key").primaryKey(),
  attempts: integer("attempts").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();
