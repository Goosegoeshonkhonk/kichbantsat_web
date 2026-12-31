import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminContentSchemas } from "@/contracts/admin-content";
import { withService } from "@/db/client";
import { auditLog, contentDrafts, contentRevisions, scenarios, staff } from "@/db/schema";
import { publishContentDraft, saveContentDraft, undoLastContentPublish } from "@/modules/content";

const hasDb = Boolean(process.env.DATABASE_URL);
const fixture = {
  staffId: randomUUID(),
  scenarioId: randomUUID(),
  tag: randomUUID().slice(0, 10),
};

describe.skipIf(!hasDb)("admin content publishing on the dev database", () => {
  beforeAll(async () => {
    await withService(async (tx) => {
      await tx.insert(staff).values({ id: fixture.staffId, name: "CMS integration", email: `cms-${fixture.tag}@example.test` });
      await tx.insert(scenarios).values({
        id: fixture.scenarioId,
        slug: `cms-${fixture.tag}`,
        name: `CMS test ${fixture.tag}`,
        difficulty: 1,
        playersMin: 4,
        playersMax: 6,
        durationMin: 60,
        durationMax: 120,
        priceDay: 100_000,
        priceNight: 120_000,
        status: "draft",
      });
    });
  });

  afterAll(async () => {
    await withService(async (tx) => {
      await tx.delete(auditLog).where(eq(auditLog.actorStaffId, fixture.staffId));
      await tx.delete(contentDrafts).where(and(eq(contentDrafts.entityType, "scenario"), eq(contentDrafts.entityId, fixture.scenarioId)));
      await tx.delete(contentRevisions).where(and(eq(contentRevisions.entityType, "scenario"), eq(contentRevisions.entityId, fixture.scenarioId)));
      await tx.delete(scenarios).where(eq(scenarios.id, fixture.scenarioId));
      await tx.delete(staff).where(eq(staff.id, fixture.staffId));
    });
  });

  it("publishes a validated price change and restores the previous snapshot on undo", async () => {
    const draft = adminContentSchemas.scenario.parse({
      slug: `cms-${fixture.tag}`,
      name: `CMS test ${fixture.tag}`,
      lede: "",
      description: "",
      badge: "",
      ageMin: null,
      difficulty: 1,
      horror: 0,
      playersMin: 4,
      playersMax: 6,
      durationMin: 60,
      durationMax: 120,
      priceDay: 150_000,
      priceNight: 170_000,
      gmRate: 0,
      coverUrl: "/covers/nyc.jpg",
      coverAlt: "",
      metaTitle: "",
      metaDescription: "",
      status: "published",
      genreIds: [],
      locationIds: [],
    });

    expect(await saveContentDraft("scenario", fixture.scenarioId, draft, fixture.staffId)).toBe(true);
    expect(await publishContentDraft("scenario", fixture.scenarioId, fixture.staffId)).toBe(true);
    const [published] = await withService((tx) => tx.select({ cover: scenarios.coverUrl, status: scenarios.status, priceDay: scenarios.priceDay }).from(scenarios).where(eq(scenarios.id, fixture.scenarioId)));
    expect(published).toEqual({ cover: "/covers/nyc.jpg", status: "published", priceDay: 150_000 });

    expect(await undoLastContentPublish("scenario", fixture.scenarioId, fixture.staffId)).toBe(true);
    const [restored] = await withService((tx) => tx.select({ status: scenarios.status, priceDay: scenarios.priceDay }).from(scenarios).where(eq(scenarios.id, fixture.scenarioId)));
    const revisions = await withService((tx) => tx.select({ version: contentRevisions.version, action: contentRevisions.action }).from(contentRevisions).where(and(eq(contentRevisions.entityType, "scenario"), eq(contentRevisions.entityId, fixture.scenarioId))));
    expect(restored).toEqual({ status: "draft", priceDay: 100_000 });
    expect(revisions.map((revision) => [revision.version, revision.action])).toEqual([[1, "publish"], [2, "undo"]]);
  });
});
