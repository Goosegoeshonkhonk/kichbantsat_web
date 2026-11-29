import { describe, expect, it } from "vitest";
import { selectHome, type ScenarioRow } from "@/modules/content/service/home";

const row = (id: string, name: string, status: ScenarioRow["status"]): ScenarioRow => ({
  id,
  slug: id,
  name,
  lede: `${name} lede`,
  badge: null,
  coverUrl: `/covers/${id}.jpg`,
  priceDay: 200000,
  priceNight: 250000,
  playersMin: 5,
  playersMax: 6,
  durationMin: 180,
  durationMax: 240,
  status,
  genres: ["Phá án"],
});

const rows = [row("hidden", "Ẩn", "hidden"), row("draft", "Nháp", "draft"), row("live", "Đang mở", "published")];

describe("selectHome", () => {
  it("keeps only published scenarios and picks the featured one", () => {
    const home = selectHome(rows, "live");
    expect(home.scenarios.map((s) => s.slug)).toEqual(["live"]);
    expect(home.featured?.slug).toBe("live");
    expect(home.scenarios).toContainEqual(home.featured);
  });

  it("never features a hidden or draft scenario", () => {
    expect(selectHome(rows, "hidden").featured).toBeNull();
    expect(selectHome(rows, "draft").featured).toBeNull();
  });

  it("has no featured scenario when none is set", () => {
    expect(selectHome(rows, null).featured).toBeNull();
  });

  it("sorts by Vietnamese name and drops internal fields", () => {
    const home = selectHome([row("b", "Thược Dược Đen", "published"), row("a", "Ánh trăng", "published")], null);
    expect(home.scenarios.map((s) => s.name)).toEqual(["Ánh trăng", "Thược Dược Đen"]);
    expect(home.scenarios[0]).not.toHaveProperty("status");
    expect(home.scenarios[0]).not.toHaveProperty("id");
  });
});
