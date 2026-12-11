import { describe, expect, it } from "vitest";
import type { ScenarioCard } from "@/contracts/content";
import { filterScenarios } from "@/ui/filter-scenarios";

const scenarios: ScenarioCard[] = [
  { slug: "easy", name: "Ánh Trăng", lede: "Mở đầu nhẹ nhàng", badge: null, coverUrl: null, priceDay: 159000, priceNight: 199000, playersMin: 5, playersMax: 5, durationMin: 180, durationMax: 210, genres: ["Tình cảm"] },
  { slug: "dark", name: "Thược Dược Đen", lede: "Bông hoa bí ẩn", badge: null, coverUrl: null, priceDay: 199000, priceNight: 239000, playersMin: 5, playersMax: 5, durationMin: 210, durationMax: 240, genres: ["Kinh dị", "Phá án"] },
  { slug: "long", name: "Vụ Nha Quán", lede: "Một vụ án phòng kín", badge: null, coverUrl: null, priceDay: 219000, priceNight: 259000, playersMin: 6, playersMax: 6, durationMin: 240, durationMax: 270, genres: ["Phá án"] },
];

describe("filterScenarios", () => {
  it("combines normalized search and topic filters", () => {
    expect(filterScenarios(scenarios, { query: "thuoc duoc", genre: "Kinh dị" }).map((item) => item.slug)).toEqual(["dark"]);
  });

  it("filters by duration, starting price, and compatible party size", () => {
    expect(filterScenarios(scenarios, { duration: "medium", price: "240", players: "5" }).map((item) => item.slug)).toEqual(["dark"]);
    expect(filterScenarios(scenarios, { duration: "long", players: "6" }).map((item) => item.slug)).toEqual(["long"]);
  });
});
