import { and, asc, count, desc, eq, gt, ne, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { withService, type Db } from "@/db/client";
import { auditLog, bookings, contentDrafts, contentPages, contentRevisions, faqEntries, genres, locations, media, newsPosts, scenarioGenres, scenarioLocations, scenarios, siteSettings, slots } from "@/db/schema";
import { adminContentSchemas, textToBlocks, type AdminContentPayload, type ContentEntityType } from "@/contracts/admin-content";

const entityLabels: Record<ContentEntityType, string> = { scenario: "Hồ sơ", news: "Bản tin", page: "Trang thông tin", faq: "Câu hỏi", location: "Cơ sở", site_settings: "Thông tin quán" };
const toText = (blocks: unknown) => Array.isArray(blocks) ? blocks.map((block) => block && typeof block === "object" && "text" in block ? String(block.text ?? "") : "").filter(Boolean).join("\n\n") : "";
const mediaUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ?? ""}/storage/v1/object/public/public-media/${path.split("/").map(encodeURIComponent).join("/")}`;

export async function getAdminContentIndex() {
  return withService(async (tx) => {
    const result: { entityType: ContentEntityType; entityId: string; title: string; image?: string | null; status: string; hasDraft: boolean }[] = [];
    const push = (entityType: ContentEntityType, rows: { id: string; image?: string | null; title: string; status: string }[], drafts: { entityId: string }[]) => {
      const draftIds = new Set(drafts.map((draft) => draft.entityId));
      result.push(...rows.map((row) => ({ entityType, entityId: row.id, title: row.title, image: row.image, status: row.status, hasDraft: draftIds.has(row.id) })));
    };
    const scenarioRows = await tx.select({ id: scenarios.id, title: scenarios.name, image:scenarios.coverUrl, status: scenarios.status }).from(scenarios).orderBy(asc(scenarios.name));
    const scenarioDrafts = await tx.select({ entityId: contentDrafts.entityId }).from(contentDrafts).where(eq(contentDrafts.entityType, "scenario"));
    push("scenario", scenarioRows, scenarioDrafts);
    const newsRows = await tx.select({ id: newsPosts.id, title: newsPosts.title, image:newsPosts.coverUrl, status: newsPosts.status }).from(newsPosts).orderBy(desc(newsPosts.updatedAt));
    const newsDrafts = await tx.select({ entityId: contentDrafts.entityId }).from(contentDrafts).where(eq(contentDrafts.entityType, "news"));
    push("news", newsRows, newsDrafts);
    const pageRows = await tx.select({ id: contentPages.id, title: contentPages.title, status: contentPages.status }).from(contentPages).orderBy(asc(contentPages.title));
    const pageDrafts = await tx.select({ entityId: contentDrafts.entityId }).from(contentDrafts).where(eq(contentDrafts.entityType, "page"));
    push("page", pageRows, pageDrafts);
    const faqRows = await tx.select({ id: faqEntries.id, title: faqEntries.question, status: faqEntries.status }).from(faqEntries).orderBy(asc(faqEntries.sortOrder));
    const faqDrafts = await tx.select({ entityId: contentDrafts.entityId }).from(contentDrafts).where(eq(contentDrafts.entityType, "faq"));
    push("faq", faqRows, faqDrafts);
    const locationRows = await tx.select({ id: locations.id, title: locations.name, status: locations.active }).from(locations).orderBy(asc(locations.city), asc(locations.name));
    const locationDrafts = await tx.select({ entityId: contentDrafts.entityId }).from(contentDrafts).where(eq(contentDrafts.entityType, "location"));
    push("location", locationRows.map((row) => ({ ...row, status: row.status ? "active" : "hidden" })), locationDrafts);
    const [draft] = await tx.select({ entityId: contentDrafts.entityId }).from(contentDrafts).where(and(eq(contentDrafts.entityType, "site_settings"), eq(contentDrafts.entityId, "1")));
    result.push({ entityType: "site_settings", entityId: "1", title: "Thông tin quán", status: "active", hasDraft: Boolean(draft) });
    return result;
  });
}

async function currentSnapshot(tx: Db, entityType: ContentEntityType, entityId: string): Promise<Record<string, unknown> | null> {
  if (entityType === "scenario") {
    const [row] = await tx.select().from(scenarios).where(eq(scenarios.id, entityId));
    if (!row) return null;
    const genreRows = await tx.select({ id: scenarioGenres.genreId }).from(scenarioGenres).where(eq(scenarioGenres.scenarioId, entityId));
    const locationRows = await tx.select({ id: scenarioLocations.locationId }).from(scenarioLocations).where(eq(scenarioLocations.scenarioId, entityId));
    return { ...row, genreIds: genreRows.map((item) => item.id), locationIds: locationRows.map((item) => item.id) };
  }
  if (entityType === "news") { const [row] = await tx.select().from(newsPosts).where(eq(newsPosts.id, entityId)); return row ?? null; }
  if (entityType === "page") { const [row] = await tx.select().from(contentPages).where(eq(contentPages.id, entityId)); return row ?? null; }
  if (entityType === "faq") { const [row] = await tx.select().from(faqEntries).where(eq(faqEntries.id, entityId)); return row ?? null; }
  if (entityType === "location") { const [row] = await tx.select().from(locations).where(eq(locations.id, entityId)); return row ?? null; }
  const [row] = await tx.select().from(siteSettings).where(eq(siteSettings.id, 1));
  return row ?? { id: 1, featuredScenarioId: null, hotline: null, openingHours: null, messengerUrl: null, zaloNumber: null };
}

export async function getAdminContentRecord(entityType: ContentEntityType, entityId: string) {
  return withService(async (tx) => {
    const live = await currentSnapshot(tx, entityType, entityId);
    if (!live) return null;
    const [draft] = await tx.select({ payload: contentDrafts.payload, updatedAt: contentDrafts.updatedAt }).from(contentDrafts)
      .where(and(eq(contentDrafts.entityType, entityType), eq(contentDrafts.entityId, entityId)));
    const [revision] = await tx.select({ version: contentRevisions.version, action: contentRevisions.action, createdAt: contentRevisions.createdAt }).from(contentRevisions)
      .where(and(eq(contentRevisions.entityType, entityType), eq(contentRevisions.entityId, entityId))).orderBy(desc(contentRevisions.version)).limit(1);
    const mediaRows = await tx.select({ id: media.id, originalName: media.originalName, alt: media.alt, path: media.paths, createdAt: media.createdAt })
      .from(media).where(eq(media.status, "ready")).orderBy(desc(media.createdAt)).limit(12);
    const mediaOptions = mediaRows.map((item) => ({ id: item.id, label: item.originalName, alt: item.alt, url: mediaUrl(item.path["960"]) }));
    const editable = (draft?.payload ?? live) as Record<string, unknown>;
    const payload = { ...editable, ...(entityType === "news" || entityType === "page" ? { bodyText: typeof editable.bodyText === "string" ? editable.bodyText : toText(editable.body ?? []) } : {}) };
    const liveEditable: Record<string, unknown> = { ...live, ...(entityType === "news" || entityType === "page" ? { bodyText: toText(live.body ?? []) } : {}) };
    const diff = draft ? Object.entries(draft.payload).flatMap(([field, after]) => JSON.stringify(liveEditable[field] ?? null) === JSON.stringify(after ?? null) ? [] : [{ field, before: liveEditable[field] ?? null, after }]) : [];
    if (entityType === "scenario") {
      const genreOptions = await tx.select({ id: genres.id, name: genres.name }).from(genres).orderBy(asc(genres.name));
      const locationOptions = await tx.select({ id: locations.id, name: locations.name, city: locations.city, active: locations.active }).from(locations).orderBy(asc(locations.city), asc(locations.name));
      const priceChanged = diff.some(({ field }) => field === "priceDay" || field === "priceNight" || field === "gmRate");
      const [priceImpact] = priceChanged
        ? await tx.select({ count: count() }).from(bookings).innerJoin(slots, eq(slots.id, bookings.slotId))
          .where(and(eq(bookings.scenarioId, entityId), ne(bookings.status, "cancelled"), gt(slots.startAt, new Date())))
        : [{ count: 0 }];
      return { liveCover: String(live.coverUrl??''), liveSlug:String(live.slug??''), entityType, entityId, label: entityLabels[entityType], payload, diff, draftAt: draft?.updatedAt ?? null, latestRevision: revision ?? null, genreOptions, locationOptions, mediaOptions, priceImpactCount: priceImpact.count };
    }
    if (entityType === "site_settings") {
      const scenarioOptions = await tx.select({ id: scenarios.id, name: scenarios.name }).from(scenarios).orderBy(asc(scenarios.name));
      return { entityType, entityId, label: entityLabels[entityType], payload, diff, draftAt: draft?.updatedAt ?? null, latestRevision: revision ?? null, scenarioOptions, mediaOptions };
    }
    return { entityType, entityId, label: entityLabels[entityType], payload, diff, draftAt: draft?.updatedAt ?? null, latestRevision: revision ?? null, mediaOptions };
  });
}

function canonicalSnapshot(entityType: ContentEntityType, payload: AdminContentPayload): Record<string, unknown> {
  const value = payload as unknown as Record<string, unknown>;
  if (entityType === "news" || entityType === "page") {
    const { bodyText, ...rest } = value;
    return { ...rest, body: textToBlocks(String(bodyText ?? "")) };
  }
  return value;
}

async function applySnapshot(tx: Db, entityType: ContentEntityType, entityId: string, snapshot: Record<string, unknown>) {
  if (entityType === "scenario") {
    const { genreIds, locationIds, ...values } = snapshot;
    const fields = { ...values };
    delete fields.id;
    delete fields.createdAt;
    delete fields.updatedAt;
    const [updated] = await tx.update(scenarios).set({ ...fields, updatedAt: new Date() } as typeof scenarios.$inferInsert).where(eq(scenarios.id, entityId)).returning({ id: scenarios.id });
    if (!updated) return false;
    await tx.delete(scenarioGenres).where(eq(scenarioGenres.scenarioId, entityId));
    await tx.delete(scenarioLocations).where(eq(scenarioLocations.scenarioId, entityId));
    const genresToAdd = Array.isArray(genreIds) ? genreIds.filter((id): id is string => typeof id === "string") : [];
    const locationsToAdd = Array.isArray(locationIds) ? locationIds.filter((id): id is string => typeof id === "string") : [];
    if (genresToAdd.length) await tx.insert(scenarioGenres).values(genresToAdd.map((genreId) => ({ scenarioId: entityId, genreId })));
    if (locationsToAdd.length) await tx.insert(scenarioLocations).values(locationsToAdd.map((locationId) => ({ scenarioId: entityId, locationId })));
    return true;
  }
  if (entityType === "news") {
    const values = { ...snapshot };
    delete values.id;
    delete values.bodyText;
    delete values.createdAt;
    const [updated] = await tx.update(newsPosts).set({ ...values, publishedAt: values.status === "published" ? (values.publishedAt instanceof Date ? values.publishedAt : new Date()) : null, updatedAt: new Date() } as typeof newsPosts.$inferInsert).where(eq(newsPosts.id, entityId)).returning({ id: newsPosts.id });
    return Boolean(updated);
  }
  if (entityType === "page") {
    const values = { ...snapshot };
    delete values.id;
    delete values.bodyText;
    delete values.updatedAt;
    const [updated] = await tx.update(contentPages).set({ ...values, updatedAt: new Date() } as typeof contentPages.$inferInsert).where(eq(contentPages.id, entityId)).returning({ id: contentPages.id });
    return Boolean(updated);
  }
  if (entityType === "faq") {
    const fields = { ...snapshot };
    delete fields.id;
    delete fields.updatedAt;
    const [updated] = await tx.update(faqEntries).set({ ...fields, updatedAt: new Date() } as typeof faqEntries.$inferInsert).where(eq(faqEntries.id, entityId)).returning({ id: faqEntries.id });
    return Boolean(updated);
  }
  if (entityType === "location") {
    const fields = { ...snapshot };
    delete fields.id;
    delete fields.createdAt;
    const [updated] = await tx.update(locations).set(fields as typeof locations.$inferInsert).where(eq(locations.id, entityId)).returning({ id: locations.id });
    return Boolean(updated);
  }
  const values = { ...snapshot };
  delete values.id;
  await tx.insert(siteSettings).values({ id: 1, ...values } as typeof siteSettings.$inferInsert).onConflictDoUpdate({ target: siteSettings.id, set: values as typeof siteSettings.$inferInsert });
  return true;
}

export async function saveContentDraft(entityType: ContentEntityType, entityId: string, payload: AdminContentPayload, actorStaffId: string) {
  return withService(async (tx) => {
    const live = await currentSnapshot(tx, entityType, entityId);
    if (!live) return false;
    const [saved] = await tx.insert(contentDrafts).values({ entityType, entityId, payload: payload as unknown as Record<string, unknown>, updatedBy: actorStaffId })
      .onConflictDoUpdate({ target: [contentDrafts.entityType, contentDrafts.entityId], set: { payload: payload as unknown as Record<string, unknown>, updatedBy: actorStaffId, updatedAt: new Date() } }).returning({ id: contentDrafts.id });
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: entityType, rowId: entityId, action: "save_content_draft", after: { draftId: saved.id } });
    return true;
  });
}

export async function createAdminContentEntity(entityType: ContentEntityType, actorStaffId: string) {
  return withService(async (tx) => {
    const suffix = randomBytes(3).toString("hex");
    let entityId: string;
    let payload: Record<string, unknown>;
    if (entityType === "scenario") {
      const [row] = await tx.insert(scenarios).values({ slug: `ho-so-moi-${suffix}`, name: "Hồ sơ mới · cần biên tập", difficulty: 1, horror: 0, playersMin: 4, playersMax: 6, durationMin: 120, durationMax: 180, priceDay: 0, priceNight: 0, gmRate: 0, status: "draft" }).returning({ id: scenarios.id });
      entityId = row.id;
      payload = { slug: `ho-so-moi-${suffix}`, name: "Hồ sơ mới · cần biên tập", lede: "", description: "", badge: "", ageMin: null, difficulty: 1, horror: 0, playersMin: 4, playersMax: 6, durationMin: 120, durationMax: 180, priceDay: 0, priceNight: 0, gmRate: 0, coverUrl: "", coverAlt: "", metaTitle: "", metaDescription: "", status: "draft", genreIds: [], locationIds: [] };
    } else if (entityType === "news") {
      const [row] = await tx.insert(newsPosts).values({ slug: `ban-tin-moi-${suffix}`, title: "Bản tin mới · cần biên tập", status: "draft" }).returning({ id: newsPosts.id });
      entityId = row.id;
      payload = { slug: `ban-tin-moi-${suffix}`, title: "Bản tin mới · cần biên tập", summary: "", bodyText: "", coverUrl: "", coverAlt: "", metaTitle: "", metaDescription: "", status: "draft" };
    } else if (entityType === "page") {
      const [row] = await tx.insert(contentPages).values({ slug: `trang-moi-${suffix}`, title: "Trang mới · cần biên tập", status: "draft" }).returning({ id: contentPages.id });
      entityId = row.id;
      payload = { slug: `trang-moi-${suffix}`, title: "Trang mới · cần biên tập", description: "", bodyText: "", metaTitle: "", metaDescription: "", status: "draft" };
    } else if (entityType === "faq") {
      const [row] = await tx.insert(faqEntries).values({ question: "Câu hỏi mới · cần biên tập", answer: "", category: "Chung", status: "draft" }).returning({ id: faqEntries.id });
      entityId = row.id;
      payload = { question: "Câu hỏi mới · cần biên tập", answer: "", category: "Chung", sortOrder: 100, status: "draft" };
    } else if (entityType === "location") {
      const slug = `co-so-moi-${suffix}`;
      const [row] = await tx.insert(locations).values({ city: "Chưa chọn thành phố", name: "Cơ sở mới · cần biên tập", slug, active: false }).returning({ id: locations.id });
      entityId = row.id;
      payload = { city: "Chưa chọn thành phố", name: "Cơ sở mới · cần biên tập", slug, address: "", phone: "", openingHours: "", mapUrl: "", metaTitle: "", metaDescription: "", npcAvailable: false, costumeAvailable: false, active: false };
    } else {
      await tx.insert(siteSettings).values({ id: 1 }).onConflictDoNothing();
      entityId = "1";
      payload = { hotline: "", openingHours: "", messengerUrl: "", zaloNumber: "", featuredScenarioId: "" };
    }
    await tx.insert(contentDrafts).values({ entityType, entityId, payload, updatedBy: actorStaffId }).onConflictDoUpdate({ target: [contentDrafts.entityType, contentDrafts.entityId], set: { payload, updatedBy: actorStaffId, updatedAt: new Date() } });
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: entityType, rowId: entityId, action: "create_content_draft", after: { title: String(payload.name ?? payload.title ?? payload.question ?? entityLabels[entityType]) } });
    return entityId;
  });
}

async function nextVersion(tx: Db, entityType: ContentEntityType, entityId: string) {
  const [last] = await tx.select({ version: contentRevisions.version }).from(contentRevisions)
    .where(and(eq(contentRevisions.entityType, entityType), eq(contentRevisions.entityId, entityId))).orderBy(desc(contentRevisions.version)).limit(1);
  return (last?.version ?? 0) + 1;
}

export async function publishContentDraft(entityType: ContentEntityType, entityId: string, actorStaffId: string) {
  return withService(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${entityType}), hashtext(${entityId}))`);
    const [draft] = await tx.select({ id: contentDrafts.id, payload: contentDrafts.payload }).from(contentDrafts)
      .where(and(eq(contentDrafts.entityType, entityType), eq(contentDrafts.entityId, entityId))).for("update");
    if (!draft) return false;
    const parsed = adminContentSchemas[entityType].safeParse(draft.payload);
    if (!parsed.success) return false;
    const values = parsed.data as unknown as Record<string, unknown>;
    if (typeof values.slug === "string") {
      const slug = values.slug;
      const collision = entityType === "scenario"
        ? await tx.select({ id: scenarios.id }).from(scenarios).where(and(eq(scenarios.slug, slug), sql`${scenarios.id} <> ${entityId}`)).limit(1)
        : entityType === "news"
          ? await tx.select({ id: newsPosts.id }).from(newsPosts).where(and(eq(newsPosts.slug, slug), sql`${newsPosts.id} <> ${entityId}`)).limit(1)
          : entityType === "page"
            ? await tx.select({ id: contentPages.id }).from(contentPages).where(and(eq(contentPages.slug, slug), sql`${contentPages.id} <> ${entityId}`)).limit(1)
            : entityType === "location"
              ? await tx.select({ id: locations.id }).from(locations).where(and(eq(locations.slug, slug), sql`${locations.id} <> ${entityId}`)).limit(1)
              : [];
      if (collision.length) return false;
    }
    const before = await currentSnapshot(tx, entityType, entityId);
    if (!before) return false;
    const after = canonicalSnapshot(entityType, parsed.data as AdminContentPayload);
    if (!await applySnapshot(tx, entityType, entityId, after)) return false;
    const version = await nextVersion(tx, entityType, entityId);
    await tx.insert(contentRevisions).values({ entityType, entityId, version, action: "publish", beforeSnapshot: before, afterSnapshot: after, changedBy: actorStaffId });
    await tx.delete(contentDrafts).where(eq(contentDrafts.id, draft.id));
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: entityType, rowId: entityId, action: "publish_content", after: { version } });
    return true;
  });
}

export async function undoLastContentPublish(entityType: ContentEntityType, entityId: string, actorStaffId: string) {
  return withService(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${entityType}), hashtext(${entityId}))`);
    const [last] = await tx.select().from(contentRevisions).where(and(eq(contentRevisions.entityType, entityType), eq(contentRevisions.entityId, entityId))).orderBy(desc(contentRevisions.version)).limit(1);
    if (!last || last.action !== "publish" || !last.beforeSnapshot) return false;
    const beforeUndo = await currentSnapshot(tx, entityType, entityId);
    if (!beforeUndo || !await applySnapshot(tx, entityType, entityId, last.beforeSnapshot)) return false;
    const version = await nextVersion(tx, entityType, entityId);
    await tx.insert(contentRevisions).values({ entityType, entityId, version, action: "undo", beforeSnapshot: beforeUndo, afterSnapshot: last.beforeSnapshot, changedBy: actorStaffId });
    await tx.delete(contentDrafts).where(and(eq(contentDrafts.entityType, entityType), eq(contentDrafts.entityId, entityId)));
    await tx.insert(auditLog).values({ actorStaffId, source: "portal", tableName: entityType, rowId: entityId, action: "undo_content", after: { undoneVersion: last.version, newVersion: version } });
    return true;
  });
}

export function contentEntityLabel(entityType: ContentEntityType) { return entityLabels[entityType]; }
