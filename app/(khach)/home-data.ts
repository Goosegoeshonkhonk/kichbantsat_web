import { cacheLife, cacheTag } from "next/cache";
import { getHomeData } from "@/modules/content";

/**
 * Cached home data. Tagged "content" so publishing expires it immediately. Lives in app/ because
 * modules may not import next/* (spec 4.2).
 */
export async function getCachedHomeData() {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return getHomeData();
}
