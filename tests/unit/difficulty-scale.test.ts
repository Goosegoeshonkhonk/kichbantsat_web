import { describe, expect, it } from "vitest";
import { adminContentSchemas } from "@/modules/content";
import { formatDifficulty } from "@/ui/format";

// The shop's posters rate difficulty out of seven stars, and horror out of five.
describe("the difficulty scale", () => {
  it("reads as stars out of seven", () => {
    expect(formatDifficulty(2)).toBe("2/7");
    expect(formatDifficulty(6)).toBe("6/7");
  });

  it("lets an admin save one to seven stars and nothing else", () => {
    const saves = (difficulty: string) => adminContentSchemas.scenario.safeParse({
      slug: "ho-so-moi", name: "Hồ sơ mới", lede: "", description: "", badge: "", ageMin: "", difficulty, horror: "0",
      playersMin: "4", playersMax: "6", durationMin: "120", durationMax: "180", priceDay: "159000", priceNight: "179000", gmRate: "0",
      coverUrl: "", coverAlt: "", metaTitle: "", metaDescription: "", status: "draft", genreIds: [], locationIds: [],
    }).success;
    expect(["1", "5", "6", "7"].map(saves)).toEqual([true, true, true, true]);
    expect(["0", "8"].map(saves)).toEqual([false, false]);
  });
});
