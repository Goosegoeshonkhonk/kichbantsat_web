import { isPreviewSiteUrl } from "@/lib/preview-site";

type Script = { slug: string; name: string; coverUrl: string | null };
type Row = Script & { count: number; players: number; positive: number };

// Sessions, players and good reviews. Each column has its own leader, so every filter shows a
// different order while the team reviews the layout.
const SAMPLE: [number, number, number][] = [
  [18, 96, 41],
  [24, 88, 22],
  [12, 104, 30],
  [30, 72, 35],
  [9, 54, 47],
  [15, 60, 18],
];

/**
 * The preview site has no finished sessions yet, so its leaderboard would stay empty. There, and
 * only there, an empty leaderboard is filled with made-up figures marked as a sample. Real rows,
 * once any exist, always win; production never sees the sample.
 */
export function rankingOrPreview<T extends Row>(
  rows: T[],
  scripts: Script[],
  preview = isPreviewSiteUrl(),
): { rows: Row[]; sample: boolean } {
  if (rows.length || !preview) return { rows, sample: false };
  return {
    rows: scripts.slice(0,SAMPLE.length).map(({ slug, name, coverUrl }, i) => {
      const [count, players, positive] = SAMPLE[i % SAMPLE.length];
      return { slug, name, coverUrl, count, players, positive };
    }),
    sample: true,
  };
}
