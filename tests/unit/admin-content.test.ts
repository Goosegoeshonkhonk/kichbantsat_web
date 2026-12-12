import { describe, expect, it } from "vitest";
import { adminContentSchemas, textToBlocks } from "@/modules/content";

describe("admin content draft validation", () => {
  it("validates scenario ranges and restricts image URLs to https", () => {
    const base = {
      slug: "ho-so-moi", name: "Hồ sơ mới", lede: "", description: "", badge: "", ageMin: "", difficulty: "2", horror: "0",
      playersMin: "4", playersMax: "6", durationMin: "120", durationMax: "180", priceDay: "159000", priceNight: "179000", gmRate: "0",
      coverUrl: "http://example.com/cover.jpg", coverAlt: "Ảnh bìa", metaTitle: "", metaDescription: "", status: "draft", genreIds: [], locationIds: [],
    };
    expect(adminContentSchemas.scenario.safeParse(base).success).toBe(false);
    const normalized = adminContentSchemas.scenario.parse({ ...base, coverUrl: "https://example.com/cover.jpg" });
    expect(adminContentSchemas.scenario.safeParse(normalized).success).toBe(true);
    expect(adminContentSchemas.scenario.safeParse({ ...base, coverUrl: "https://example.com/cover.jpg", playersMin: "7" }).success).toBe(false);
  });

  it("only turns plain paragraphs into safe content blocks", () => {
    expect(textToBlocks("Đoạn một\n\nĐoạn hai")).toEqual([
      { type: "paragraph", text: "Đoạn một" },
      { type: "paragraph", text: "Đoạn hai" },
    ]);
    expect(textToBlocks("  ")).toEqual([]);
  });
});
