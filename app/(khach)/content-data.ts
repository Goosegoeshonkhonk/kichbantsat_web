import { unstable_cache } from "next/cache";
import { cache } from "react";
import { isPreviewSiteUrl } from "@/lib/preview-site";
const contentCache: typeof unstable_cache = isPreviewSiteUrl() ? cache : unstable_cache;
import { getPublicContentPage, getPublicFaq, getPublicLocation, getPublicLocations, getPublicNews, getPublicNewsPost, getPublicScenario, getPublicScenarios } from "@/modules/content";

const cacheOptions = { revalidate: 86_400, tags: ["content"] };

const cachedPublicScenarios = contentCache(getPublicScenarios, ["public-scenarios"], cacheOptions);
const cachedPublicScenario = contentCache(getPublicScenario, ["public-scenario"], cacheOptions);
const cachedPublicLocations = contentCache(getPublicLocations, ["public-locations"], cacheOptions);
const cachedPublicLocation = contentCache(getPublicLocation, ["public-location"], cacheOptions);
const cachedPublicNews = contentCache(getPublicNews, ["public-news"], cacheOptions);
const cachedPublicNewsPost = contentCache(getPublicNewsPost, ["public-news-post"], cacheOptions);
const cachedPublicContentPage = contentCache(getPublicContentPage, ["public-content-page"], cacheOptions);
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
  return cachedPublicContentPage(slug);
}

export function getCachedPublicFaq() {
  return cachedPublicFaq();
}
