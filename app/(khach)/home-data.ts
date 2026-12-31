import { cache } from "react";
import { unstable_cache } from "next/cache";
import { isPreviewSiteUrl } from "@/lib/preview-site";
import { getHomeData } from "@/modules/content";

/**
 * Cached home data. Tagged "content" so publishing expires it immediately. Lives in app/ because
 * modules may not import next/* (spec 4.2).
 */
export const getCachedHomeData = isPreviewSiteUrl() ? cache(getHomeData) : unstable_cache(getHomeData, ["home-data"], {
  revalidate: 86_400,
  tags: ["content"],
});
