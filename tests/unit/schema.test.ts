import { getTableName, is } from "drizzle-orm";
import { PgTable, getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "@/db/schema";

const TABLES = [
  "locations",
  "rooms",
  "genres",
  "scenarios",
  "scenario_genres",
  "scenario_locations",
  "site_settings",
  "staff",
  "staff_roles",
  "audit_log",
  "outbox_events",
  "login_attempts",
  "system_heartbeat",
];

// .enableRLS() narrows the table type, so filter at runtime with is() and widen back to PgTable.
const tables = Object.values(schema).filter((value) => is(value, PgTable)) as unknown as PgTable[];

describe("db schema", () => {
  it("defines exactly the 13 tables of phase 0", () => {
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
});
