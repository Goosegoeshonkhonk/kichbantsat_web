import { and, asc, desc, eq, isNotNull, lte } from "drizzle-orm";
import type { Db } from "@/db/client";
import { contentPages, faqEntries, newsPosts } from "@/db/schema";

export function listPublishedNews(tx: Db) {
  return tx
    .select({ slug: newsPosts.slug, title: newsPosts.title, summary: newsPosts.summary, coverUrl: newsPosts.coverUrl, coverAlt: newsPosts.coverAlt, metaTitle: newsPosts.metaTitle, metaDescription: newsPosts.metaDescription, publishedAt: newsPosts.publishedAt })
    .from(newsPosts)
    .where(and(eq(newsPosts.status, "published"), isNotNull(newsPosts.publishedAt), lte(newsPosts.publishedAt, new Date())))
    .orderBy(desc(newsPosts.publishedAt));
}

export async function getPublishedNews(tx: Db, slug: string) {
  const [post] = await tx
      .select({ slug: newsPosts.slug, title: newsPosts.title, summary: newsPosts.summary, body: newsPosts.body, coverUrl: newsPosts.coverUrl, coverAlt: newsPosts.coverAlt, metaTitle: newsPosts.metaTitle, metaDescription: newsPosts.metaDescription, publishedAt: newsPosts.publishedAt })
    .from(newsPosts)
    .where(and(eq(newsPosts.slug, slug), eq(newsPosts.status, "published"), isNotNull(newsPosts.publishedAt), lte(newsPosts.publishedAt, new Date())));
  return post ?? null;
}

export async function getPublishedPage(tx: Db, slug: string) {
  const [page] = await tx
    .select({ slug: contentPages.slug, title: contentPages.title, description: contentPages.description, body: contentPages.body, metaTitle: contentPages.metaTitle, metaDescription: contentPages.metaDescription, updatedAt: contentPages.updatedAt })
    .from(contentPages)
    .where(and(eq(contentPages.slug, slug), eq(contentPages.status, "published")));
  return page ?? null;
}

export function listPublishedPages(tx: Db) {
  return tx.select({ slug: contentPages.slug, updatedAt: contentPages.updatedAt }).from(contentPages)
    .where(eq(contentPages.status, "published")).orderBy(asc(contentPages.slug));
}

export function listPublishedFaq(tx: Db) {
  return tx
    .select({ question: faqEntries.question, answer: faqEntries.answer, category: faqEntries.category })
    .from(faqEntries)
    .where(eq(faqEntries.status, "published"))
    .orderBy(asc(faqEntries.sortOrder), asc(faqEntries.question));
}
