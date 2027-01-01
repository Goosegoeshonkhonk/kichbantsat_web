import type { Metadata } from "next";
import type { PublicLocation, ScenarioDetails, Venue } from "@/contracts/content";
import { publicPage, siteOrigin } from "@/lib/seo";
import { formatDifficulty, formatDuration, formatPlayers, formatVnd } from "@/ui/format";

const shortCity = (city: string) => (city === "Thành phố Hồ Chí Minh" ? "TP.HCM" : city);

/** What a searcher sees for a script. Many intros are only a genre, so the facts follow them. */
export function scenarioMeta(s: ScenarioDetails): Metadata {
  const players = formatPlayers(s.playersMin, s.playersMax);
  const cities = [...new Set(s.locations.map((location) => shortCity(location.city)))];
  const intro = s.lede?.trim().replace(/[.\s]+$/, "");
  const description = [
    intro,
    `Kịch bản sát ${players}, ${formatDuration(s.durationMin, s.durationMax)}, độ khó ${formatDifficulty(s.difficulty)}, từ ${formatVnd(Math.min(s.priceDay, s.priceNight))} một người`,
    cities.length ? `Có tại ${cities.join(", ")}` : "",
  ].filter(Boolean).join(". ") + ".";
  return publicPage(
    `/kich-ban/${s.slug}`,
    s.metaTitle || `${s.name} · Kịch bản sát ${players}`,
    s.metaDescription || description,
    s.coverUrl ? { url: s.coverUrl, alt: s.coverAlt || s.name } : undefined,
  );
}

export function locationMeta(l: PublicLocation, venue: Venue): Metadata {
  const city = shortCity(l.city);
  const hours = l.openingHours || venue.openingHours;
  const phone = l.phone || venue.hotline;
  return publicPage(
    `/co-so/${l.slug}`,
    l.metaTitle || (l.name.includes(l.city) ? `Kịch bản sát ${city}` : `Kịch bản sát ${l.name.replaceAll(" · ", ", ")}, ${city}`),
    l.metaDescription || [
      `X Kịch Bản Sát tại ${l.address || city}.`,
      hours && `Mở cửa ${hours}.`,
      phone && `Điện thoại ${phone}.`,
      "Xem kịch bản có ở cơ sở và ca còn chỗ.",
    ].filter(Boolean).join(" "),
  );
}

/** Structured data for one location. Google needs an address, so a location without one says nothing. */
export function locationSchema(l: PublicLocation, venue: Venue) {
  const origin = siteOrigin();
  if (!origin || !l.address) return null;
  const url = `${origin}/co-so/${l.slug}`;
  const phone = (l.phone || venue.hotline).replace(/\D/g, "").replace(/^0/, "+84");
  const hours = (l.openingHours || venue.openingHours).match(/^(\d{2}:\d{2})\s*(?:đến|-|–)\s*(\d{2}:\d{2})$/);
  return {
    "@context": "https://schema.org",
    "@type": "EntertainmentBusiness",
    "@id": url + "#co-so",
    name: `X Kịch Bản Sát ${l.name}`,
    url,
    image: origin + "/illustrations/story-theatre.webp",
    parentOrganization: { "@id": origin + "/#organization" },
    address: { "@type": "PostalAddress", streetAddress: l.address, addressLocality: l.city, addressCountry: "VN" },
    ...(phone ? { telephone: phone } : {}),
    ...(hours ? { openingHours: `Mo-Su ${hours[1]}-${hours[2]}` } : {}),
    ...(l.mapUrl ? { hasMap: l.mapUrl } : {}),
  };
}

export function breadcrumbSchema(trail: [name: string, path: string][]) {
  const origin = siteOrigin();
  if (!origin) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: origin + path })),
  };
}
