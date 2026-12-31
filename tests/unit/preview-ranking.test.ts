import { describe, expect, it } from "vitest";
import { rankingOrPreview } from "@/app/(khach)/preview-ranking";
import { ranked } from "@/ui/RankingTabs";

const scripts = ["vu-nha-quan", "nien-luan", "thuoc-duoc-den", "yandere-3", "thong-bao-tim-nguoi"].map((slug) => ({
  slug,
  name: "Hồ sơ " + slug,
  coverUrl: null,
}));

describe("leaderboard sample on the preview site", () => {
  it("keeps real figures, and never makes any up outside the preview site", () => {
    const real = [{ slug: "nien-luan", name: "Niên Luân", coverUrl: null, count: 1, players: 5, positive: 0 }];
    expect(rankingOrPreview([], scripts, false)).toEqual({ rows: [], sample: false });
    expect(rankingOrPreview(real, scripts, true)).toEqual({ rows: real, sample: false });
  });

  it("fills an empty preview leaderboard so each filter puts a different script first", () => {
    const { rows, sample } = rankingOrPreview([], scripts, true);
    expect(sample).toBe(true);
    expect(rows.map((r) => r.slug)).toEqual(scripts.map((s) => s.slug));
    expect(rows.every((r) => r.count > 0 && r.players > 0 && r.positive > 0)).toBe(true);
    const leaders = (["count", "players", "positive"] as const).map((metric) => ranked(rows, metric)[0].slug);
    expect(new Set(leaders).size).toBe(3);
  });
});
