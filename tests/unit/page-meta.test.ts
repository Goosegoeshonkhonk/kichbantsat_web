import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { breadcrumbSchema, locationMeta, locationSchema, scenarioMeta } from "@/app/(khach)/page-meta";
import type { PublicLocation, ScenarioDetails } from "@/contracts/content";

const base = "https://kichbansat.vn";
beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SITE_URL", base));
afterEach(() => vi.unstubAllEnvs());

const place: PublicLocation = {
  city: "Hà Nội", name: "Trần Đại Nghĩa", slug: "hn-tran-dai-nghia", address: "391 Trần Đại Nghĩa, Hoàng Mai, Hà Nội",
  phone: null, openingHours: null, mapUrl: null, npcAvailable: false, costumeAvailable: false,
};
const venue = { hotline: "0989 896 833", openingHours: "09:00 đến 23:00" };
const script: ScenarioDetails = {
  slug: "guong", name: "Gương", lede: "Thuần phá án", badge: null, coverUrl: "/covers/menu/guong.webp", priceDay: 159000, priceNight: 199000,
  playersMin: 6, playersMax: 6, durationMin: 240, durationMax: 240, genres: ["Thuần phá án"], description: null, ageMin: null, difficulty: 3, horror: 0,
  locations: [place, { ...place, name: "Nguyễn Chí Thanh", slug: "hn-nguyen-chi-thanh" }],
};

it("tells searchers what a script is, even when its intro is two words", () => {
  const meta = scenarioMeta(script);
  expect(meta.title).toBe("Gương · Kịch bản sát 6 người");
  expect(meta.description).toBe("Thuần phá án. Kịch bản sát 6 người, 4 giờ, độ khó 3/7, từ 159.000đ một người. Có tại Hà Nội.");
  expect(meta.alternates?.canonical).toBe(base + "/kich-ban/guong");
});

it("does not double the full stop, and leaves out places it does not know", () => {
  expect(scenarioMeta({ ...script, lede: "Hai câu. Không dành cho người mới.", locations: [] }).description)
    .toBe("Hai câu. Không dành cho người mới. Kịch bản sát 6 người, 4 giờ, độ khó 3/7, từ 159.000đ một người.");
});

it("keeps the title and description an editor wrote", () => {
  const meta = scenarioMeta({ ...script, metaTitle: "Tựa riêng", metaDescription: "Mô tả riêng" });
  expect([meta.title, meta.description]).toEqual(["Tựa riêng", "Mô tả riêng"]);
  expect(locationMeta({ ...place, metaTitle: "Tựa riêng" }, venue).title).toBe("Tựa riêng");
});

it("names the game and the city on a location page", () => {
  const meta = locationMeta(place, venue);
  expect(meta.title).toBe("Kịch bản sát Trần Đại Nghĩa, Hà Nội");
  expect(meta.description).toBe("X Kịch Bản Sát tại 391 Trần Đại Nghĩa, Hoàng Mai, Hà Nội. Mở cửa 09:00 đến 23:00. Điện thoại 0989 896 833. Xem kịch bản có ở cơ sở và ca còn chỗ.");
  expect(locationMeta({ ...place, city: "Thành phố Hồ Chí Minh", name: "Nguyễn Gia Trí · Bình Thạnh" }, venue).title)
    .toBe("Kịch bản sát Nguyễn Gia Trí, Bình Thạnh, TP.HCM");
  expect(locationMeta({ ...place, city: "Hải Phòng", name: "Cơ sở trung tâm Hải Phòng", address: "" }, venue).title).toBe("Kịch bản sát Hải Phòng");
});

it("describes a location to Google Maps and Search", () => {
  expect(locationSchema({ ...place, phone: "0915 690 033" }, venue)).toMatchObject({
    "@type": "EntertainmentBusiness", name: "X Kịch Bản Sát Trần Đại Nghĩa", url: base + "/co-so/hn-tran-dai-nghia",
    telephone: "+84915690033", openingHours: "Mo-Su 09:00-23:00",
    address: { "@type": "PostalAddress", streetAddress: "391 Trần Đại Nghĩa, Hoàng Mai, Hà Nội", addressLocality: "Hà Nội", addressCountry: "VN" },
  });
  expect(locationSchema(place, venue)?.telephone).toBe("+84989896833");
});

it("says nothing about a location without an address, unreadable hours, or a preview site", () => {
  expect(locationSchema({ ...place, address: "" }, venue)).toBeNull();
  expect(locationSchema({ ...place, openingHours: "Cuối tuần" }, venue)).not.toHaveProperty("openingHours");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  expect(locationSchema(place, venue)).toBeNull();
  expect(breadcrumbSchema([["Kho kịch bản", "/kich-ban"]])).toBeNull();
});

it("lists the trail to a page", () => {
  expect(breadcrumbSchema([["Kho kịch bản", "/kich-ban"], ["Gương", "/kich-ban/guong"]])?.itemListElement).toEqual([
    { "@type": "ListItem", position: 1, name: "Kho kịch bản", item: base + "/kich-ban" },
    { "@type": "ListItem", position: 2, name: "Gương", item: base + "/kich-ban/guong" },
  ]);
});
