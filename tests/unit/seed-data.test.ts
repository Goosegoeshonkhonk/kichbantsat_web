import { describe, expect, it } from "vitest";
import { SEED_GENRES, SEED_LOCATIONS, SEED_SCENARIO_LOCATIONS, SEED_SCENARIOS, SEED_SITE, toSlug } from "@/db/seed/data";

const bySlug = (slug: string) => SEED_SCENARIOS.find((s) => s.scenario.slug === slug)?.scenario;

describe("seed data from the prototype", () => {
  it("has the six scenarios of demo-v2", () => {
    expect(SEED_SCENARIOS).toHaveLength(6);
  });

  it("carries Niên Luân exactly, durations in minutes", () => {
    expect(bySlug("nien-luan")).toMatchObject({
      name: "Niên Luân",
      badge: "Kịch bản top 1 suy luận logic",
      priceDay: 229000,
      priceNight: 269000,
      playersMin: 5,
      playersMax: 5,
      durationMin: 240,
      durationMax: 270,
      gmRate: 300000,
      coverUrl: "/covers/nienluan.jpg",
      status: "published",
    });
  });

  it("carries Vụ Nha Quán with six players", () => {
    expect(bySlug("vu-nha-quan")).toMatchObject({ playersMin: 6, playersMax: 6 });
  });

  it("respects the database checks", () => {
    for (const { scenario: s } of SEED_SCENARIOS) {
      expect(s.playersMin).toBeLessThanOrEqual(s.playersMax);
      expect(s.durationMin).toBeLessThanOrEqual(s.durationMax);
      expect(s.difficulty).toBeGreaterThanOrEqual(1);
      expect(s.difficulty).toBeLessThanOrEqual(5);
      expect(s.horror ?? 0).toBeLessThanOrEqual(5);
    }
  });

  it("has five facilities in four cities with stable slugs", () => {
    expect(SEED_LOCATIONS.map((l) => l.slug)).toEqual([
      "hn-tran-dai-nghia",
      "hn-nguyen-chi-thanh",
      "hcm-nguyen-hue",
      "hp-trung-tam",
      "bn-trung-tam",
    ]);
    expect(new Set(SEED_LOCATIONS.map((l) => l.city))).toEqual(
      new Set(["Hà Nội", "Thành phố Hồ Chí Minh", "Hải Phòng", "Bắc Ninh"]),
    );
  });

  it("keeps facilities without a verified address closed (A-6)", () => {
    for (const l of SEED_LOCATIONS) {
      if (!l.address) expect(l.active).toBe(false);
    }
  });

  it("lists each genre once, gathered from the scenarios", () => {
    const tags = new Set(SEED_SCENARIOS.flatMap((s) => s.genres));
    expect(SEED_GENRES.map((g) => g.name).sort()).toEqual([...tags].sort());
    expect(new Set(SEED_GENRES.map((g) => g.slug)).size).toBe(SEED_GENRES.length);
  });

  it("links every scenario to every facility in dev, with valid slugs", () => {
    expect(SEED_SCENARIO_LOCATIONS).toHaveLength(30);
    const scenarioSlugs = new Set(SEED_SCENARIOS.map((s) => s.scenario.slug));
    const locationSlugs = new Set(SEED_LOCATIONS.map((l) => l.slug));
    for (const pair of SEED_SCENARIO_LOCATIONS) {
      expect(scenarioSlugs.has(pair.scenarioSlug)).toBe(true);
      expect(locationSlugs.has(pair.locationSlug)).toBe(true);
    }
  });

  it("features Niên Luân with the venue hotline and hours", () => {
    expect(SEED_SITE).toEqual({ featuredSlug: "nien-luan", hotline: "0989 896 833", openingHours: "09:00 đến 23:00" });
  });

  it("turns Vietnamese names into ASCII slugs", () => {
    expect(toSlug("100 cách chết của người yêu cũ")).toBe("100-cach-chet-cua-nguoi-yeu-cu");
    expect(toSlug("Đền Đỏ · Án phòng kín")).toBe("den-do-an-phong-kin");
  });
});
