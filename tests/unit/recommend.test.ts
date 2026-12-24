import { expect, it } from "vitest";
import { experience, recommend } from "@/modules/content/domain/recommend";

const card = {
  name: "Hồ sơ",
  slug: "one",
  ageMin: 14,
  lede: null,
  badge: null,
  coverUrl: null,
  playersMin: 4,
  playersMax: 6,
  durationMin: 180,
  durationMax: 210,
  priceDay: 180000,
  priceNight: 240000,
  difficulty: 3,
  horror: 0,
  genres: ["Suy luận"],
};
const preferences = { genres: [], skip: [], avoidHorror: false };
it("keeps the boundaries of all four experience levels", () => {
  expect([0, 2, 3, 5, 6, 12, 13, undefined].map(experience)).toEqual([
    "new",
    "new",
    "some",
    "some",
    "regular",
    "regular",
    "many",
    "mixed",
  ]);
});
it("keeps hard constraints, paid time windows and excludes played stories", () => {
  const prefs = {
    ...preferences,
    played: 14,
    players: 5,
    minutes: 210,
    youngest: 14,
    budget: 200000,
    avoidHorror: true,
  };
  expect(recommend([card], prefs)).toMatchObject([{ day: true, night: false }]);
  for (const extra of [
    { skip: ["one"] },
    { players: 3 },
    { players: 7 },
    { minutes: 209 },
    { youngest: 13 },
    { budget: 179999 },
  ])
    expect(recommend([card], { ...prefs, ...extra })).toEqual([]);
  expect(recommend([{ ...card, horror: 1 }], prefs)).toEqual([]);
});
it("prioritises the requested genre and the beginner shelf, then caps results at three", () => {
  const cards = [
    card,
    { ...card, slug: "two", beginner: "Dễ theo" },
    { ...card, slug: "three", genres: ["Hài"] },
    { ...card, slug: "four" },
  ];
  expect(recommend(cards, { ...preferences, played: 1, genres: ["Hài"] }).map((r) => r.card.slug)).toEqual([
    "three",
    "two",
    "one",
  ]);
});
