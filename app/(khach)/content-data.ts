import { cacheLife, cacheTag } from "next/cache";
import { getPublicContentPage, getPublicFaq, getPublicLocation, getPublicLocations, getPublicNews, getPublicNewsPost, getPublicScenario, getPublicScenarios } from "@/modules/content";

export async function getCachedPublicScenarios() {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return getPublicScenarios();
}

export async function getCachedPublicScenario(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return getPublicScenario(slug);
}

export async function getCachedPublicLocations() {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return getPublicLocations();
}

export async function getCachedPublicLocation(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return getPublicLocation(slug);
}

export async function getCachedPublicNews() {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return getPublicNews();
}

export async function getCachedPublicNewsPost(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return getPublicNewsPost(slug);
}

export async function getCachedPublicContentPage(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return getPublicContentPage(slug);
}

export async function getCachedPublicFaq() {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return getPublicFaq();
}
