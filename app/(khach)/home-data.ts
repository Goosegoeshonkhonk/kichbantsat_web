import { cacheTag } from "next/cache";
import { getHomeData } from "@/modules/content";

/**
 * Cached home data. Tagged "content" so publishing (revalidateTag("content"), plan Task 11 and M6)
 * refreshes it. Lives in app/ because modules may not import next/* (spec 4.2).
 */
export async function getCachedHomeData() {
  "use cache";
  cacheTag("content");
  return getHomeData();
}
