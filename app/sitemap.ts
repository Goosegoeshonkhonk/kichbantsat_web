import { isDemoEnvironment } from "@/lib/demo";
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { communityIndex } from "@/modules/booking";
import { siteOrigin } from "@/lib/seo";
import { getPublicContentPages } from "@/modules/content";
import {
  getCachedPublicFaq,
  getCachedPublicLocations,
  getCachedPublicNews,
  getCachedPublicScenarios,
} from "./(khach)/content-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Without this, Next renders the sitemap once at build time. io() only waits with Cache Components on.
  await connection();
  const origin = siteOrigin();
  if (isDemoEnvironment(process.env.APP_ENV) || !origin) return [];
  const [scenarios, locations, news, pages, faq, community] = await Promise.all([
    getCachedPublicScenarios(),
    getCachedPublicLocations(),
    getCachedPublicNews(),
    getPublicContentPages(),
    getCachedPublicFaq(),
    communityIndex(),
  ]);
  const entries: MetadataRoute.Sitemap = [{ url: origin + "/" }];
  const reserved = new Set([
    "tu-van",
    "admin",
    "nhan-vien",
    "api",
    "dat-cho",
    "dat-lich",
    "tra-cuu",
    "chinh-sach-bao-mat",
    "hoi-dap",
  ]);
  for (const path of ["huong-dan-tan-thu", "ghep-keo", "doi-ngu-dm", "bang-xep-hang"] as const) {
    reserved.add(path);
    if (path === "huong-dan-tan-thu" || community[path]) entries.push({ url: origin + "/" + path });
  }
  if (community["doi-ngu-dm"])
    for (const id of community.profileIds) entries.push({ url: origin + "/doi-ngu-dm/" + id });
  for (const [path, items] of [
    ["kich-ban", scenarios],
    ["co-so", locations],
    ["tin-tuc", news],
  ] as const) {
    reserved.add(path);
    if (items.length) entries.push({ url: origin + "/" + path });
    for (const item of items) entries.push({ url: origin + "/" + path + "/" + item.slug });
  }
  if (faq.length) entries.push({ url: origin + "/hoi-dap" });
  for (const page of pages) {
    if (!reserved.has(page.slug) && /^[a-z0-9-]+$/.test(page.slug)) {
      entries.push({ url: origin + "/" + page.slug, lastModified: page.updatedAt });
    }
  }
  return entries;
}
