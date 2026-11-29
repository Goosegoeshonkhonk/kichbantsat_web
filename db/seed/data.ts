import type { locations, scenarios } from "../schema";

/**
 * Seed data for the dev database, copied from prototype/demo-v2.html (SCN, LOCATIONS, SITE).
 * Scenario facts come from the venue poster; facilities have no verified address yet, so they stay
 * closed (plan A-6). Production is seeded only once real facility data replaces these rows.
 */

type NewScenario = typeof scenarios.$inferInsert;
type NewLocation = typeof locations.$inferInsert;

export function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const hours = (h: number) => Math.round(h * 60);

type PrototypeScenario = {
  id: string;
  name: string;
  age: number;
  tags: string[];
  diff: number;
  horror: number;
  min: number;
  max: number;
  durMin: number;
  durMax: number;
  priceDay: number;
  priceNight: number;
  rate: number;
  lede: string;
  badge?: string;
};

// demo-v2.html, const SCN (durations in hours there, minutes here).
const PROTOTYPE: PrototypeScenario[] = [
  { id: "nyc", name: "100 cách chết của người yêu cũ", age: 16, tags: ["Phá án", "Giả tưởng", "Tranh luận"], diff: 3, horror: 0, min: 5, max: 5, durMin: 3, durMax: 3.5, priceDay: 159000, priceNight: 199000, rate: 200000, lede: "Người yêu cũ của tất cả mọi người chết trong một đêm. Mỗi người có một lý do, và một cách. Tranh luận để tìm ra ai nói thật." },
  { id: "timnguoi", name: "Thông báo tìm người", age: 17, tags: ["Phá án", "Suy luận logic", "Tâm linh nhẹ"], diff: 4, horror: 1, min: 5, max: 5, durMin: 4, durMax: 4, priceDay: 209000, priceNight: 249000, rate: 250000, lede: "Một tờ thông báo tìm người dán trên tường cũ. Người mất tích đã về, nhưng không ai nhận ra. Suy luận bằng chứng, đừng tin ký ức." },
  { id: "thuocduoc", name: "Thược Dược Đen", age: 17, tags: ["Phá án", "Kinh dị", "Siêu nhiên"], diff: 4, horror: 4, min: 5, max: 5, durMin: 3.5, durMax: 4, priceDay: 199000, priceNight: 239000, rate: 250000, lede: "The Black Dahlia. Một bông hoa đen để lại ở mỗi hiện trường. Kinh dị bốn sao, không dành cho người yếu tim." },
  { id: "nienluan", name: "Niên Luân", age: 16, tags: ["Phá án", "Suy luận", "Siêu nhiên"], diff: 5, horror: 1, min: 5, max: 5, durMin: 4, durMax: 4.5, priceDay: 229000, priceNight: 269000, rate: 300000, badge: "Kịch bản top 1 suy luận logic", lede: "Thời gian quay vòng như kim đồng hồ. Mỗi vòng lặp lộ thêm một mảnh sự thật. Kịch bản suy luận nặng nhất của quán." },
  { id: "nhaquan", name: "Vụ Nha Quán", age: 16, tags: ["Phá án", "Suy luận", "Án phòng kín"], diff: 5, horror: 1, min: 6, max: 6, durMin: 4, durMax: 4.5, priceDay: 219000, priceNight: 259000, rate: 300000, lede: "Một quán trọ phố đèn neon, một căn phòng khoá trái từ bên trong, sáu người có mặt. Án phòng kín kinh điển." },
  { id: "yandere", name: "Yandere 3", age: 16, tags: ["Phá án", "Suy luận", "Khôi phục câu chuyện"], diff: 4, horror: 1, min: 6, max: 6, durMin: 4.5, durMax: 5, priceDay: 239000, priceNight: 279000, rate: 300000, lede: "Chúng ta không hề gần như bình thường. Ghép lại câu chuyện từ những mảnh ký ức bị cắt rời của sáu người." },
];

export const SEED_SCENARIOS: { scenario: NewScenario; genres: string[] }[] = PROTOTYPE.map((p) => ({
  scenario: {
    slug: toSlug(p.name),
    name: p.name,
    lede: p.lede,
    badge: p.badge ?? null,
    ageMin: p.age,
    difficulty: p.diff,
    horror: p.horror,
    playersMin: p.min,
    playersMax: p.max,
    durationMin: hours(p.durMin),
    durationMax: hours(p.durMax),
    priceDay: p.priceDay,
    priceNight: p.priceNight,
    gmRate: p.rate,
    coverUrl: `/covers/${p.id}.jpg`,
    status: "published",
  },
  genres: p.tags,
}));

export const SEED_GENRES = [...new Set(PROTOTYPE.flatMap((p) => p.tags))].map((name) => ({ name, slug: toSlug(name) }));

// demo-v2.html, const LOCATIONS. Prototype ids hp-main / bn-main become hp-trung-tam / bn-trung-tam.
const facility = (city: string, slug: string, name: string): NewLocation => ({ city, slug, name, address: "", active: false });

export const SEED_LOCATIONS: NewLocation[] = [
  facility("Hà Nội", "hn-tran-dai-nghia", "Trần Đại Nghĩa"),
  facility("Hà Nội", "hn-nguyen-chi-thanh", "Nguyễn Chí Thanh"),
  facility("Thành phố Hồ Chí Minh", "hcm-nguyen-hue", "Nguyễn Huệ · Quận 1"),
  facility("Hải Phòng", "hp-trung-tam", "Cơ sở trung tâm Hải Phòng"),
  facility("Bắc Ninh", "bn-trung-tam", "Cơ sở trung tâm Bắc Ninh"),
];

// No real data yet on which scenario runs where: in dev, every scenario at every facility.
export const SEED_SCENARIO_LOCATIONS = SEED_SCENARIOS.flatMap(({ scenario }) =>
  SEED_LOCATIONS.map((l) => ({ scenarioSlug: scenario.slug, locationSlug: l.slug })),
);

export const SEED_SITE = { featuredSlug: "nien-luan", hotline: "0989 896 833", openingHours: "09:00 đến 23:00" };
