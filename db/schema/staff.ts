import { isNotNull, sql } from "drizzle-orm";
import { boolean, check, date, integer, jsonb, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { locations } from "./locations";

export const ROLES = ["admin", "page_duty", "gm"] as const;

export const staff = pgTable("staff", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Supabase auth.users id. No FK to auth.* so the schema stays plain Postgres (spec 6.5).
  authUserId: uuid("auth_user_id").unique(),
  name: text("name").notNull(),
  username: text("username"),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("staff_username_unique_idx").on(sql`lower(${t.username})`).where(isNotNull(t.username))]).enableRLS();

// location_id is null for roles that span every facility (an admin), so it cannot be part of
// a primary key; uniqueness treats two nulls as equal instead.
export const staffRoles = pgTable(
  "staff_roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    role: text("role", { enum: ROLES }).notNull(),
    locationId: uuid("location_id").references(() => locations.id, { onDelete: "cascade" }),
  },
  (t) => [
    unique("staff_roles_staff_role_location_unique").on(t.staffId, t.role, t.locationId).nullsNotDistinct(),
    check("staff_roles_role_check", sql`${t.role} in ('admin', 'page_duty', 'gm')`),
  ],
).enableRLS();

export const staffCalendar = pgTable("staff_calendar", {
  id: uuid("id").primaryKey().defaultRandom(),
  roleId: uuid("role_id").notNull().references(() => staffRoles.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  kind: text("kind", { enum: ["free", "duty"] }).notNull(),
  windows: jsonb("windows").$type<{ from: string; to: string }[]>().notNull(),
  note: text("note").notNull().default(""),
  revision: integer("revision").notNull().default(1),
  editor: uuid("editor").references(() => staff.id, { onDelete: "set null" }),
}, t => [
  unique("staff_calendar_day").on(t.roleId,t.day,t.kind),
  check("staff_calendar_kind", sql`${t.kind} in ('free','duty')`),
  check("staff_calendar_windows", sql`jsonb_typeof(${t.windows})='array' and jsonb_array_length(${t.windows}) <= 6`),
]).enableRLS();
