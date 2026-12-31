import { readEffect } from "./effect";
import { validImage } from "./covers";
import { z } from "zod";

export const CONTENT_ENTITY_TYPES = ["scenario", "news", "page", "faq", "location", "site_settings"] as const;
export type ContentEntityType = typeof CONTENT_ENTITY_TYPES[number];
const slug = z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const status = z.enum(["draft", "published", "hidden"]);
const optionalText = (max = 1000) => z.preprocess((value) => value === null ? "" : value, z.string().trim().max(max).transform((value) => value || null));
const optionalUrl = z.preprocess((value) => value === null ? "" : value, z.string().trim().max(2000).refine((value) => !value || /^https:\/\//i.test(value), "Chỉ hỗ trợ URL https.").transform((value) => value || null));
const cover = z.preprocess(v=>v??"",z.string().trim().max(2000).refine(v=>!v||validImage(v),"Chọn ảnh trong thư viện hoặc đường dẫn HTTPS.").transform(v=>v||null));
const optionalInteger = z.preprocess((value) => value === "" || value === null ? null : Number(value), z.number().int().nullable());
const int = (min: number, max: number) => z.preprocess((value) => Number(value), z.number().int().min(min).max(max));

export const adminContentSchemas = {
  scenario: z.object({
    slug, name: z.string().trim().min(2).max(160), lede: optionalText(500), description: optionalText(20_000), badge: optionalText(80),
    ageMin: optionalInteger, difficulty: int(1, 5), horror: int(0, 5), playersMin: int(1, 20), playersMax: int(1, 20),
    durationMin: int(1, 600), durationMax: int(1, 600), priceDay: int(0, 1_000_000_000), priceNight: int(0, 1_000_000_000), gmRate: int(0, 1_000_000_000),
    sceneEffect: z.string().max(512).refine(s => !s || !!readEffect(s), "Hiệu ứng không hợp lệ").nullish().transform(s=>s||null),
    coverUrl: cover, coverAlt: z.string().trim().max(500), metaTitle: optionalText(180), metaDescription: optionalText(320), status,
    genreIds: z.array(z.uuid()).max(12), locationIds: z.array(z.uuid()).max(30),
  }).refine((value) => value.playersMin <= value.playersMax && value.durationMin <= value.durationMax && (value.ageMin === null || value.ageMin >= 0), "Kiểm tra lại khoảng số người, thời lượng và độ tuổi."),
  news: z.object({
    slug, title: z.string().trim().min(2).max(180), summary: z.string().trim().max(600), bodyText: z.string().trim().max(30_000),
    coverUrl: cover, coverAlt: z.string().trim().max(500), metaTitle: optionalText(180), metaDescription: optionalText(320), status,
  }),
  page: z.object({
    slug, title: z.string().trim().min(2).max(180), description: z.string().trim().max(600), bodyText: z.string().trim().max(30_000),
    metaTitle: optionalText(180), metaDescription: optionalText(320), status,
  }),
  faq: z.object({ question: z.string().trim().min(3).max(300), answer: z.string().trim().min(3).max(10_000), category: z.string().trim().min(1).max(100), sortOrder: int(0, 100_000), status }),
  location: z.object({
    city: z.string().trim().min(2).max(100), name: z.string().trim().min(2).max(160), slug, address: z.string().trim().max(500),
    phone: z.string().trim().max(30).transform((value) => value || null), openingHours: optionalText(500), mapUrl: optionalUrl,
    metaTitle: optionalText(180), metaDescription: optionalText(320), npcAvailable: z.boolean(), costumeAvailable: z.boolean(), active: z.boolean(),
  }),
  site_settings: z.object({ hotline: z.string().trim().max(40).transform((value) => value || null), openingHours: z.string().trim().max(500).transform((value) => value || null), messengerUrl: optionalUrl, zaloNumber: z.string().trim().max(40).transform((value) => value || null), featuredScenarioId: z.string().trim().transform((value) => value || null).pipe(z.uuid().nullable()) }),
} satisfies Record<ContentEntityType, z.ZodType>;

export type AdminContentPayload = { [K in ContentEntityType]: z.infer<(typeof adminContentSchemas)[K]> }[ContentEntityType];

function readString(form: FormData, key: string) { return String(form.get(key) ?? ""); }

export function parseAdminContentForm(entityType: ContentEntityType, form: FormData) {
  const raw: Record<string, unknown> = {};
  form.forEach((value, key) => { if (typeof value === "string") raw[key] = value; });
  for (const key of ["genreIds", "locationIds"]) raw[key] = form.getAll(key).map(String);
  for (const key of ["npcAvailable", "costumeAvailable", "active"]) raw[key] = form.get(key) === "on";
  if (entityType === "news" || entityType === "page") raw.bodyText = readString(form, "bodyText");
  const result = adminContentSchemas[entityType].safeParse(raw);
  return result.success ? { ok: true as const, data: result.data } : { ok: false as const, error: result.error.issues[0]?.message ?? "Kiểm tra lại thông tin." };
}

export function textToBlocks(value: string) {
  return value.split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean).map((text) => ({ type: "paragraph", text }));
}
