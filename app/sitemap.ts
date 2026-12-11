import type { MetadataRoute } from "next";
import { io } from "next/cache";
import { getPublicContentPages, getPublicLocations, getPublicNews, getPublicScenarios } from "@/modules/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Domain is a deployment decision; never publish localhost or a guessed canonical domain.
  await io();
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!base) return [];
  const origin = new URL(base).origin;
  const [scenarios, locations, news, pages] = await Promise.all([getPublicScenarios(), getPublicLocations(), getPublicNews(), getPublicContentPages()]);
  const paths = ["/", "/kich-ban", "/co-so", "/tin-tuc", "/ve-chung-toi", "/hoi-dap", "/coc-va-huy"];
  return [
    ...paths.map((path) => ({ url: new URL(path, origin).toString(), changeFrequency: "weekly" as const })),
    ...scenarios.map((scenario) => ({ url: new URL(`/kich-ban/${scenario.slug}`, origin).toString(), changeFrequency: "monthly" as const })),
    ...locations.map((location) => ({ url: new URL(`/co-so/${location.slug}`, origin).toString(), changeFrequency: "monthly" as const })),
    ...news.map((post) => ({ url: new URL(`/tin-tuc/${post.slug}`, origin).toString(), changeFrequency: "monthly" as const, lastModified: post.publishedAt ?? undefined })),
    ...pages.filter((page) => !paths.includes(`/${page.slug}`)).map((page) => ({ url: new URL(`/${page.slug}`, origin).toString(), changeFrequency: "monthly" as const, lastModified: page.updatedAt })),
  ];
}
