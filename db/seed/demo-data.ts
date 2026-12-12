import type { ContentBlockRecord } from "../schema/publishing";

/**
 * Demo data for trying the site end to end on the dev database (pnpm demo:apply / pnpm demo:remove).
 * Every location and news post carries the slug prefix below; everything else hangs off those rows,
 * so removal never touches the prototype seed or anything an admin created. Never run against prod.
 */
export const DEMO_PREFIX = "demo-";

export type DemoRoom = { name: string; capacity: number };
export type DemoLocation = {
  slug: string;
  city: string;
  name: string;
  address: string;
  openingHours: string;
  npcAvailable: boolean;
  costumeAvailable: boolean;
  rooms: DemoRoom[];
};

const ROOMS: DemoRoom[] = [
  { name: "Phòng Hồng Lâu", capacity: 10 },
  { name: "Phòng Sương Mù", capacity: 8 },
];

export const DEMO_LOCATIONS: DemoLocation[] = [
  {
    slug: "demo-hn-nguyen-chi-thanh",
    city: "Hà Nội",
    name: "Nguyễn Chí Thanh",
    address: "Địa chỉ minh hoạ cho bản demo · Đống Đa, Hà Nội",
    openingHours: "14:00 – 23:00 mỗi ngày",
    npcAvailable: true,
    costumeAvailable: true,
    rooms: ROOMS,
  },
  {
    slug: "demo-hn-tran-dai-nghia",
    city: "Hà Nội",
    name: "Trần Đại Nghĩa",
    address: "Địa chỉ minh hoạ cho bản demo · Hai Bà Trưng, Hà Nội",
    openingHours: "14:00 – 23:00 mỗi ngày",
    npcAvailable: false,
    costumeAvailable: true,
    rooms: ROOMS,
  },
  {
    slug: "demo-hcm-nguyen-hue",
    city: "Thành phố Hồ Chí Minh",
    name: "Nguyễn Huệ · Quận 1",
    address: "Địa chỉ minh hoạ cho bản demo · Quận 1, TP.HCM",
    openingHours: "15:00 – 23:30 mỗi ngày",
    npcAvailable: false,
    costumeAvailable: false,
    rooms: ROOMS,
  },
];

/** weekday: 0 = Chủ nhật … 6 = Thứ bảy, as in slot_templates. A null scenario lets the group choose. */
export type DemoTemplate = {
  weekday: number;
  startTime: string;
  durationMinutes: number;
  seatsMax: number;
  roomIndex: number;
  scenarioSlug: string | null;
};

const weekdayEvening = [1, 2, 3, 4, 5].map((weekday): DemoTemplate => ({ weekday, startTime: "19:00", durationMinutes: 300, seatsMax: 6, roomIndex: 0, scenarioSlug: null }));
const weekend = [6, 0].flatMap((weekday): DemoTemplate[] => [
  { weekday, startTime: "13:30", durationMinutes: 300, seatsMax: 6, roomIndex: 0, scenarioSlug: null },
  { weekday, startTime: "19:00", durationMinutes: 300, seatsMax: 6, roomIndex: 0, scenarioSlug: null },
  { weekday, startTime: "19:30", durationMinutes: 300, seatsMax: 6, roomIndex: 1, scenarioSlug: "yandere-3" },
]);

export const DEMO_WEEKLY_TEMPLATES: DemoTemplate[] = [
  ...weekdayEvening,
  { weekday: 3, startTime: "19:30", durationMinutes: 240, seatsMax: 5, roomIndex: 1, scenarioSlug: "thuoc-duoc-den" },
  ...weekend,
];

export type DemoNewsPost = { slug: string; title: string; summary: string; body: ContentBlockRecord[]; daysAgo: number };

export const DEMO_NEWS: DemoNewsPost[] = [
  {
    slug: "demo-chao-mung-ban-thu-nghiem",
    title: "Chào mừng bạn đến bản thử nghiệm",
    summary: "Đây là bản demo để thử luồng khám phá kịch bản, chọn cơ sở và giữ chỗ. Địa chỉ, lịch và tin trong bản này chỉ để minh hoạ.",
    body: [
      { type: "paragraph", text: "Bạn đang xem bản demo của website X Kịch Bản Sát. Mọi cơ sở, phòng, lịch mở bán và bài viết ở đây được tạo để thử giao diện, không phải lịch thật của tiệm." },
      { type: "heading", text: "Bạn có thể thử" },
      { type: "list", items: ["Chọn thành phố và xem các cơ sở đang mở", "Lọc kịch bản theo thể loại, số người, thời lượng", "Giữ chỗ cho nhóm, rồi tra cứu lại bằng mã giữ chỗ"] },
      { type: "quote", text: "Mỗi kịch bản, một cuộc đời." },
    ],
    daysAgo: 0,
  },
  {
    slug: "demo-giu-cho-trong-mot-phut",
    title: "Giữ chỗ trực tuyến trong một phút",
    summary: "Chọn thành phố, cơ sở, số người, ngày và giờ. Tiệm liên hệ lại để xác nhận cọc.",
    body: [
      { type: "paragraph", text: "Trang Đặt lịch đi từng bước: thành phố, cơ sở, số người, ngày, giờ, rồi thông tin liên hệ. Chỉ những ca còn đủ chỗ cho nhóm của bạn mới hiện ra." },
      { type: "paragraph", text: "Sau khi gửi, bạn nhận mã giữ chỗ. Nhân viên sẽ liên hệ để xác nhận cọc; trong lúc chờ, chỗ của nhóm vẫn được giữ." },
    ],
    daysAgo: 3,
  },
  {
    slug: "demo-lan-dau-choi-chon-gi",
    title: "Lần đầu chơi kịch bản sát nên chọn gì?",
    summary: "Vài gợi ý nhỏ cho nhóm lần đầu vào vai.",
    body: [
      { type: "paragraph", text: "Nếu cả nhóm đều mới, hãy bắt đầu với kịch bản có thời lượng ngắn và số người khớp đúng nhóm mình." },
      { type: "list", items: ["Đọc phần giới thiệu và thể loại trước khi chọn", "Đến sớm 15 phút để nghe người dẫn hướng dẫn luật", "Nhóm đông có thể hỏi tiệm về NPC hoặc trang phục ở cơ sở hỗ trợ"] },
    ],
    daysAgo: 8,
  },
];

export type DemoSlotSource = { key: string; weekday: number; startTime: string; durationMinutes: number };

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const DEMO_HORIZON_DAYS = 28;

/** Same horizon and Vietnam-local rules as the cron generator: one slot per template per matching day, future only. */
export function buildDemoSlots<T extends DemoSlotSource>(templates: T[], now: Date): Array<{ key: T["key"]; startAt: Date; endAt: Date }> {
  const localNow = new Date(now.getTime() + VIETNAM_OFFSET_MS);
  const firstDay = Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate());
  const result: Array<{ key: T["key"]; startAt: Date; endAt: Date }> = [];
  for (let offset = 0; offset < DEMO_HORIZON_DAYS; offset += 1) {
    const day = new Date(firstDay + offset * DAY_MS);
    for (const template of templates) {
      if (template.weekday !== day.getUTCDay()) continue;
      const [hours, minutes] = template.startTime.split(":").map(Number);
      const startAt = new Date(day.getTime() + (hours * 60 + minutes) * 60_000 - VIETNAM_OFFSET_MS);
      if (startAt <= now) continue;
      result.push({ key: template.key, startAt, endAt: new Date(startAt.getTime() + template.durationMinutes * 60_000) });
    }
  }
  return result;
}
