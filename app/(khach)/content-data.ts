import { unstable_cache } from "next/cache";
import { getPublicContentPage, getPublicFaq, getPublicLocation, getPublicLocations, getPublicNews, getPublicNewsPost, getPublicScenario, getPublicScenarios } from "@/modules/content";

const cacheOptions = { revalidate: 86_400, tags: ["content"] };

const cachedPublicScenarios = unstable_cache(getPublicScenarios, ["public-scenarios"], cacheOptions);
const cachedPublicScenario = unstable_cache(getPublicScenario, ["public-scenario"], cacheOptions);
const cachedPublicLocations = unstable_cache(getPublicLocations, ["public-locations"], cacheOptions);
const cachedPublicLocation = unstable_cache(getPublicLocation, ["public-location"], cacheOptions);
const cachedPublicNews = unstable_cache(getPublicNews, ["public-news"], cacheOptions);
const cachedPublicNewsPost = unstable_cache(getPublicNewsPost, ["public-news-post"], cacheOptions);
const cachedPublicContentPage = unstable_cache(getPublicContentPage, ["public-content-page"], cacheOptions);
const cachedPublicFaq = unstable_cache(getPublicFaq, ["public-faq"], cacheOptions);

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
