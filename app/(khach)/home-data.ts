import { cache } from "react";
import { unstable_cache } from "next/cache";
import { isPreviewSiteUrl } from "@/lib/preview-site";
import { getHomeData } from "@/modules/content";

/**
 * Cached home data. Tagged "content" so publishing expires it immediately. Lives in app/ because
 * modules may not import next/* (spec 4.2).
 */
// cache(): the layout and the page both ask for it, and each ask reads KV and D1 on the Worker.
export const getCachedHomeData = cache(isPreviewSiteUrl() ? getHomeData : unstable_cache(getHomeData, ["home-data"], {
  revalidate: 86_400,
  tags: ["content"],
}));
