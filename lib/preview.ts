import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isPreviewSiteUrl } from "./preview-site";

// A build flag alone must never enable simulated bookings on a live deployment.
export function isBookingPreview() {
  if (!isPreviewSiteUrl()) return false;
  const env = getCloudflareContext().env as { APP_ENV?: string; NEXT_PUBLIC_SITE_URL?: string };
  return env.APP_ENV === "preview" && env.NEXT_PUBLIC_SITE_URL === process.env.NEXT_PUBLIC_SITE_URL;
}
