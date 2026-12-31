import { getTableName, is } from "drizzle-orm";
import { PgTable, getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "@/db/schema";

const TABLES = [
  "promotions", "ranking_issues",
  "dm_profiles", "dm_scripts", "guest_reviews", "shelf_entries", "venue_figures",
  "locations",
  "rooms",
  "genres",
  "scenarios",
  "scenario_genres",
  "scenario_locations",
  "site_settings",
  "staff",
  "staff_roles",
  "staff_calendar",
  "audit_log",
  "outbox_events",
  "login_attempts",
  "system_heartbeat",
  "content_pages",
  "news_posts",
  "faq_entries",
  "slots",
  "bookings",
  "booking_access_tokens",
  "slot_templates",
  "booking_lookup_limits",
  "booking_submit_limits",
  "booking_payments",
  "sessions",
  "automations",
  "notifications_log",
  "messenger_referral_links",
  "content_drafts",
  "content_revisions",
  "media",
  "typography",
  "web_fonts",
  "export_log",
  "sheet_sync_log",
];

// .enableRLS() narrows the table type, so filter at runtime with is() and widen back to PgTable.
const tables = Object.values(schema).filter((value) => is(value, PgTable)) as unknown as PgTable[];

describe("db schema", () => {
  it("defines the foundation and public publishing tables", () => {
    expect(tables.map((t) => getTableName(t)).sort()).toEqual([...TABLES].sort());
  });

  it("enables row level security on every table", () => {
    const withoutRls = tables.filter((t) => !getTableConfig(t).enableRLS).map((t) => getTableName(t));
    expect(withoutRls).toEqual([]);
  });

  it("limits scenario status to draft, published, hidden", () => {
    expect(getTableName(schema.scenarios)).toBe("scenarios");
    expect(schema.scenarios.status.enumValues).toEqual(["draft", "published", "hidden"]);
    expect(schema.scenarios.status.default).toBe("draft");
    const checks = getTableConfig(schema.scenarios).checks.map((c) => c.name);
    expect(checks).toEqual(
      expect.arrayContaining([
        "scenarios_status_check",
        "scenarios_players_check",
        "scenarios_price_check",
        "scenarios_difficulty_check",
        "scenarios_horror_check",
      ]),
    );
  });

  it("requires a unique email for staff", () => {
    expect(schema.staff.email.notNull).toBe(true);
    expect(schema.staff.email.isUnique).toBe(true);
    expect(schema.staff.username.notNull).toBe(false);
  });

  it("lets an admin role have no location without breaking uniqueness", () => {
    expect(schema.staffRoles.locationId.notNull).toBe(false);
    const unique = getTableConfig(schema.staffRoles).uniqueConstraints;
    expect(unique.some((u) => u.nullsNotDistinct && u.columns.map((c) => c.name).join() === "staff_id,role,location_id")).toBe(true);
  });

  it("stores money as integer dong and durations as minutes", () => {
    expect(schema.scenarios.priceDay.columnType).toBe("PgInteger");
    expect(schema.scenarios.durationMin.columnType).toBe("PgInteger");
  });

  it("supports leased outbox claims and at-least-once delivery states", () => {
    expect(schema.outboxEvents.status.enumValues).toContain("processing");
    expect(schema.outboxEvents.claimToken).toBeDefined();
    expect(schema.outboxEvents.leaseUntil).toBeDefined();
    expect(schema.outboxEvents.dedupeKey).toBeDefined();
  });

  it("keeps notification dispatch configuration and delivery logs protected by RLS", () => {
    expect(getTableConfig(schema.automations).enableRLS).toBe(true);
    expect(getTableConfig(schema.notificationsLog).enableRLS).toBe(true);
    expect(getTableConfig(schema.notificationsLog).indexes.some((index) => index.config.name === "notifications_log_idempotency_unique" && index.config.unique)).toBe(true);
  });

  it("protects Sheet sync audit logs and prevents duplicate event processing", () => {
    expect(getTableConfig(schema.sheetSyncLogs).enableRLS).toBe(true);
    expect(getTableConfig(schema.sheetSyncLogs).indexes.some((index) => index.config.name === "sheet_sync_log_event_id_unique" && index.config.unique)).toBe(true);
  });

  it("keeps public publishing records in explicit draft, published, or hidden states", () => {
    for (const table of [schema.contentPages, schema.newsPosts, schema.faqEntries]) {
      expect(table.status.enumValues).toEqual(["draft", "published", "hidden"]);
      expect(table.status.default).toBe("draft");
      expect(getTableConfig(table).enableRLS).toBe(true);
    }
  });

  it("constrains booking capacity, phone, and consent in the database", () => {
    expect(schema.slots.seatsHeld.columnType).toBe("PgInteger");
    expect(schema.bookings.phone.notNull).toBe(true);
    expect(schema.bookings.internalNote.notNull).toBe(true);
    const checks = getTableConfig(schema.bookings).checks.map((c) => c.name);
    expect(checks).toContain("bookings_phone_check");
    expect(getTableConfig(schema.slots).checks.map((c) => c.name)).toContain("slots_capacity_check");
    expect(getTableConfig(schema.slotTemplates).checks.map((c) => c.name)).toContain("slot_templates_weekday_check");
    expect(schema.bookings.consentAt.notNull).toBe(true);
  });
});
