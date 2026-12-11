import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/nhan-vien", "/api/"] }],
    ...(base ? { sitemap: `${new URL(base).origin}/sitemap.xml` } : {}),
  };
}
