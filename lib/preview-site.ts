/**
 * True only for the shared dev Worker (kichbansat-preview on workers.dev). The address is inlined
 * at build time, so a production build for kichbansat.com never matches. The account's workers.dev
 * subdomain stays out of the repo: it lives in .env.local as PREVIEW_SITE_URL.
 */
export function isPreviewSiteUrl(siteUrl: string | undefined = process.env.NEXT_PUBLIC_SITE_URL) {
  try {
    const { protocol, hostname } = new URL(siteUrl ?? "");
    return protocol === "https:" && /^kichbansat-preview\.[a-z0-9-]+\.workers\.dev$/.test(hostname);
  } catch {
    return false;
  }
}
