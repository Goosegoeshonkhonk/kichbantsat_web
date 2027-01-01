import type { Metadata } from "next";

// Use the configured origin, never an incoming Host header or a preview address.
export function siteOrigin(value = process.env.NEXT_PUBLIC_SITE_URL): string | undefined {
  if (!value?.trim()) return;
  if (!URL.canParse(value.trim())) return;
  const url = new URL(value.trim());
  if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" ||
      url.search || url.hash || !url.hostname.includes(".") ||
      /(^|\.)(localhost|workers\.dev|pages\.dev|local)$|^[\d.]+$/.test(url.hostname)) return;
  return url.origin;
}

export function publicPage(path: string, title: string, description: string, image?: { url: string; alt: string }): Metadata {
  const origin = siteOrigin();
  if (!origin) return { title, description, robots: { index: false } };
  const url = new URL(path, origin).href;
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: {
      url, title, description, locale: "vi_VN", siteName: "X Kịch Bản Sát",
      images: [image ?? { url: "/illustrations/story-theatre.webp", alt: "X Kịch Bản Sát" }],
    },
  };
}

export function siteSchema() {
  const url = siteOrigin();
  if (!url) return null;
  const name = "X Kịch Bản Sát";
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": url + "/#organization", name, url, logo: url + "/staff-512.png", sameAs: ["https://www.facebook.com/kichbansat"] },
      { "@type": "WebSite", name, url, inLanguage: "vi", publisher: { "@id": url + "/#organization" } },
    ],
  };
}
