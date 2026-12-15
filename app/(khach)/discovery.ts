import { cache } from "react";
import { discoveryData } from "@/modules/booking";
import { getSelectedCity } from "@/lib/city";
import { getCachedHomeData } from "./home-data";

export const discover = cache(async (branch?: string) => {
  const city = await getSelectedCity();
  const [{ scenarios, featured }, data] = await Promise.all([getCachedHomeData(), discoveryData(city)]);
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
  return {
    featured: featured ? pick(featured.slug)[0] : undefined,
    cards,
    collections,
    city,
    figures: data.figures,
    scripts: data.scripts,
    branches: data.branches,
    selected,
    ranking: data.ranking,
  };
});
