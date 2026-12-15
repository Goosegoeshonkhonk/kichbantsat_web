import type { MetadataRoute } from "next";
import { isDemoEnvironment } from "@/lib/demo";
import { siteOrigin } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  // Demo and preview deployments hold made-up venues and schedules: keep them out of search results.
  if (isDemoEnvironment(process.env.APP_ENV)) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  const base = siteOrigin();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/nhan-vien", "/api/"] }],
    ...(base ? { sitemap: `${base}/sitemap.xml` } : {}),
  };
}
