import type { MetadataRoute } from "next";
import { isDemoEnvironment } from "@/lib/demo";

export default function robots(): MetadataRoute.Robots {
  // Demo and preview deployments hold made-up venues and schedules: keep them out of search results.
  if (isDemoEnvironment(process.env.APP_ENV)) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/nhan-vien", "/api/"] }],
    ...(base ? { sitemap: `${new URL(base).origin}/sitemap.xml` } : {}),
  };
}
