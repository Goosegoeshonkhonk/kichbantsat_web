import { cache } from "react";
import { discoveryData } from "@/modules/booking";
import { getSelectedCity } from "@/lib/city";
import { getCachedHomeData } from "./home-data";
import { rankingOrPreview } from "./preview-ranking";

import { unstable_cache } from "next/cache";
import { isPreviewSiteUrl } from "@/lib/preview-site";

// Only public catalog and ranking data. Availability is queried separately. Every refresh is a KV
// write (1,000 a day on the free plan), so the hour is for what changes by itself: a shelf entry
// reaching its start or end, and the ranking. Edits expire it at once: "content" when content is
// published, "catalog" from Bộ sưu tập & DM.
const catalog = isPreviewSiteUrl() ? discoveryData : unstable_cache(discoveryData, ["city-catalog-v1"], {
  revalidate: 3_600, tags: ["content", "catalog"],
});

export const discover = cache(async (branch?: string) => {
  const city = await getSelectedCity();
  const [{ scenarios, featured }, data] = await Promise.all([getCachedHomeData(), catalog(city)]);
  const selected = data.branches.find((b) => b.slug === branch)?.slug;
  const local = new Set(data.links.filter((l) => !selected || l.branch === selected).map((l) => l.slug));
  const cards = scenarios.filter((s) => (!city && !selected) || local.has(s.slug));
  const pick = (slug: string) => cards.filter((c) => c.slug === slug);
  const collections = [
    ["moi", "Mới ra"],
    ["hot", "Đang hot"],
    ["de", "Dễ nhập môn"],
  ].map(([key, name]) => {
    const approved = data.entries.filter((entry) => entry.key === key);
    const items = Array.from(new Set(approved.flatMap((entry) => pick(entry.slug))));
    return {
      key,
      name,
      items: items.map((card) => ({ ...card, reason: approved.find((entry) => entry.slug === card.slug)?.reason })),
    };
  });
  const shelvesBySlug: Record<string, { key: string; name: string }[]> = {};
  for (const { key, name, items } of collections)
    for (const { slug } of items) (shelvesBySlug[slug] ??= []).push({ key, name });
  const { rows: ranking, sample: rankingSample } = rankingOrPreview(data.ranking, cards);
  return {
    featured: featured ? pick(featured.slug)[0] : undefined,
    cards,
    collections,
    city,
    figures: data.figures,
    scripts: data.scripts,
    branches: data.branches,
    selected,
    ranking,
    rankingSample,
    shelvesBySlug,
  };
});
