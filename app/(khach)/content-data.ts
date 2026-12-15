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

export function getCachedPublicNews() {
  return cachedPublicNews();
}

export function getCachedPublicNewsPost(slug: string) {
  return cachedPublicNewsPost(slug);
}

export function getCachedPublicContentPage(slug: string) {
  return cachedPublicContentPage(slug);
}

export function getCachedPublicFaq() {
  return cachedPublicFaq();
}
