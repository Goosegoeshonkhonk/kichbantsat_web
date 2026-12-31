import { describe, expect, it } from "vitest";
import type { ScenarioCard } from "@/contracts/content";
import { filterScenarios, orderByShelf } from "@/ui/filter-scenarios";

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

describe("orderByShelf", () => {
  const card = (slug: string) => ({ ...scenarios[0], slug });
  const all = ["a", "b", "c", "d", "e", "f"].map(card);
  const slugs = (cards: ScenarioCard[]) => cards.map((item) => item.slug);

  it("lists Mới ra, then Đang hot, then Dễ nhập môn, then the rest in their old order", () => {
    const shelves = [{ items: [card("e")] }, { items: [card("d"), card("b")] }, { items: [card("c")] }];
    expect(slugs(orderByShelf(all, shelves))).toEqual(["e", "d", "b", "c", "a", "f"]);
  });

  it("shows a scenario once, at its first shelf, and keeps the list when every shelf is empty", () => {
    const shelves = [{ items: [card("c")] }, { items: [card("c"), card("a")] }, { items: [card("a")] }];
    expect(slugs(orderByShelf(all, shelves))).toEqual(["c", "a", "b", "d", "e", "f"]);
    expect(slugs(orderByShelf(all, [{ items: [] }, { items: [] }]))).toEqual(slugs(all));
  });

  it("never adds a scenario the list does not have", () => {
    expect(slugs(orderByShelf(all.slice(0, 2), [{ items: [card("f"), card("b")] }]))).toEqual(["b", "a"]);
  });
});
