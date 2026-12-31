import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { staff } from "./staff";

export const PUBLISH_STATUSES = ["draft", "published", "hidden"] as const;

export type ContentBlockRecord = { type: string; text?: string; items?: string[] };

export const contentPages = pgTable(
  "content_pages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    body: jsonb("body").$type<ContentBlockRecord[]>().notNull().default([]),
    status: text("status", { enum: PUBLISH_STATUSES }).notNull().default("draft"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("content_pages_status_check", sql`${t.status} in ('draft', 'published', 'hidden')`),
    index("content_pages_status_idx").on(t.status),
  ],
).enableRLS();

export const newsPosts = pgTable(
  "news_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    body: jsonb("body").$type<ContentBlockRecord[]>().notNull().default([]),
    coverUrl: text("cover_url"),
    coverAlt: text("cover_alt").notNull().default(""),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    status: text("status", { enum: PUBLISH_STATUSES }).notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("news_posts_status_check", sql`${t.status} in ('draft', 'published', 'hidden')`),
    index("news_posts_status_published_at_idx").on(t.status, t.publishedAt),
  ],
).enableRLS();

export const contentDrafts = pgTable("content_drafts", {
  id: uuid("id").primaryKey().defaultRandom(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  updatedBy: uuid("updated_by").notNull().references(() => staff.id, { onDelete: "restrict" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("content_drafts_entity_type_check", sql`${t.entityType} in ('scenario', 'news', 'page', 'faq', 'location', 'site_settings')`),
  uniqueIndex("content_drafts_entity_unique").on(t.entityType, t.entityId),
  index("content_drafts_updated_at_idx").on(t.updatedAt),
]).enableRLS();

export const contentRevisions = pgTable("content_revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  version: integer("version").notNull(),
  action: text("action", { enum: ["publish", "undo"] }).notNull(),
  beforeSnapshot: jsonb("before_snapshot").$type<Record<string, unknown> | null>(),
  afterSnapshot: jsonb("after_snapshot").$type<Record<string, unknown>>().notNull(),
  changedBy: uuid("changed_by").notNull().references(() => staff.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("content_revisions_entity_type_check", sql`${t.entityType} in ('scenario', 'news', 'page', 'faq', 'location', 'site_settings')`),
  uniqueIndex("content_revisions_entity_version_unique").on(t.entityType, t.entityId, t.version),
  index("content_revisions_created_at_idx").on(t.createdAt),
]).enableRLS();

export const faqEntries = pgTable(
  "faq_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    category: text("category").notNull().default("Chung"),
    sortOrder: integer("sort_order").notNull().default(100),
    status: text("status", { enum: PUBLISH_STATUSES }).notNull().default("draft"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("faq_entries_status_check", sql`${t.status} in ('draft', 'published', 'hidden')`),
    index("faq_entries_status_order_idx").on(t.status, t.sortOrder),
  ],
).enableRLS();

// Keep font binaries out of the guest layout and CMS index queries.
export const webFonts = pgTable("web_fonts", {
  id: uuid("id").primaryKey().defaultRandom(),
  label: text("label").notNull(),
  format: text("format", { enum: ["woff2", "woff", "ttf", "otf"] }).notNull(),
  digest: text("digest").notNull().unique(),
  encoded: text("encoded").notNull(),
  createdBy: uuid("created_by").references(() => staff.id, { onDelete: "set null" }),
}, (t) => [
  check("web_fonts_size", sql`length(${t.encoded}) between 16 and 1048576`),
  check("web_fonts_format", sql`${t.format} in ('woff2','woff','ttf','otf')`),
]).enableRLS();

export const typography = pgTable("typography", {
  id: integer("id").primaryKey().default(1),
  heading: text("heading").notNull(),
  body: text("body").notNull(),
  revision: integer("revision").notNull().default(0),
}, (t) => [check("typography_singleton", sql`${t.id} = 1`)]).enableRLS();
