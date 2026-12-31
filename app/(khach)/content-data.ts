import { unstable_cache } from "next/cache";
import { cache } from "react";
import { isPreviewSiteUrl } from "@/lib/preview-site";
const contentCache: typeof unstable_cache = isPreviewSiteUrl() ? cache : unstable_cache;
import { getPublicContentPage, getPublicFaq, getPublicLocation, getPublicLocations, getPublicNews, getPublicNewsPost, getPublicScenario, getPublicScenarios } from "@/modules/content";

const cacheOptions = { revalidate: 86_400, tags: ["content"] };

/** Info pages that open even before anyone writes them, so "no content yet" is worth caching. */
export const BUILTIN_PAGES: readonly string[] = ["ve-chung-toi", "coc-va-huy"];

class UnknownAddress extends Error {}

/**
 * Caches a read by slug, except the answer "there is no such thing". Next stores nothing when the
 * read throws, so bots trying random addresses cannot use up the daily KV writes, one per address.
 */
function cachedBySlug<T>(read: (slug: string) => Promise<T | null | undefined>, key: string) {
  const cached = contentCache(async (slug: string) => {
    const found = await read(slug);
    if (!found) throw new UnknownAddress(slug);
    return found;
  }, [key], cacheOptions);
  return async (slug: string) => {
    try {
      return await cached(slug);
    } catch (error) {
      if (error instanceof UnknownAddress) return null;
      throw error;
    }
  };
}

const cachedPublicScenarios = contentCache(getPublicScenarios, ["public-scenarios"], cacheOptions);
const cachedPublicScenario = cachedBySlug(getPublicScenario, "public-scenario");
const cachedPublicLocations = contentCache(getPublicLocations, ["public-locations"], cacheOptions);
const cachedPublicLocation = cachedBySlug(getPublicLocation, "public-location");
const cachedPublicNews = contentCache(getPublicNews, ["public-news"], cacheOptions);
const cachedPublicNewsPost = cachedBySlug(getPublicNewsPost, "public-news-post");
const cachedPublicContentPage = cachedBySlug(getPublicContentPage, "public-content-page");
const cachedBuiltinPage = contentCache(getPublicContentPage, ["public-builtin-page"], cacheOptions);
const cachedPublicFaq = contentCache(getPublicFaq, ["public-faq"], cacheOptions);

export function getCachedPublicScenarios() {
  return cachedPublicScenarios();
}

export function getCachedPublicScenario(slug: string) {
  return cachedPublicScenario(slug);
}

export function getCachedPublicLocations() {
  return cachedPublicLocations();
}

export function getCachedPublicLocation(slug: string) {
  return cachedPublicLocation(slug);
}

// unstable_cache stores JSON: a cache hit returns publishedAt as a string, although its type still says Date.
function withPublishDate<T extends { publishedAt: Date | null }>(post: T): T {
  return { ...post, publishedAt: post.publishedAt && new Date(post.publishedAt) };
}

export async function getCachedPublicNews() {
  return (await cachedPublicNews()).map(withPublishDate);
}

export async function getCachedPublicNewsPost(slug: string) {
  const post = await cachedPublicNewsPost(slug);
  return post && withPublishDate(post);
}

export function getCachedPublicContentPage(slug: string) {
  return BUILTIN_PAGES.includes(slug) ? cachedBuiltinPage(slug) : cachedPublicContentPage(slug);
}

export function getCachedPublicFaq() {
  return cachedPublicFaq();
}
