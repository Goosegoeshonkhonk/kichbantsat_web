import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { withService } from "@/db/client";
import { scenarios, siteSettings } from "@/db/schema";
import { seedDev } from "@/db/seed/seed";

describe.skipIf(!process.env.DATABASE_URL)("re-running the seed", () => {
  it("never overwrites rows an admin has changed", async () => {
    const [before] = await withService((tx) => tx.select().from(scenarios).where(eq(scenarios.slug, "nien-luan")));
    const [siteBefore] = await withService((tx) => tx.select().from(siteSettings).where(eq(siteSettings.id, 1)));
    expect(before).toBeDefined();
    try {
      await withService(async (tx) => {
        await tx.update(scenarios).set({ status: "hidden", priceDay: 1 }).where(eq(scenarios.slug, "nien-luan"));
        await tx.update(siteSettings).set({ hotline: "0000 000 000" }).where(eq(siteSettings.id, 1));
      });
      await withService((tx) => seedDev(tx));
      const [after] = await withService((tx) => tx.select().from(scenarios).where(eq(scenarios.slug, "nien-luan")));
      const [siteAfter] = await withService((tx) => tx.select().from(siteSettings).where(eq(siteSettings.id, 1)));
      expect(after).toMatchObject({ status: "hidden", priceDay: 1 });
      expect(siteAfter.hotline).toBe("0000 000 000");
    } finally {
      await withService(async (tx) => {
        await tx.update(scenarios).set({ status: before.status, priceDay: before.priceDay }).where(eq(scenarios.slug, "nien-luan"));
        await tx.update(siteSettings).set({ hotline: siteBefore.hotline }).where(eq(siteSettings.id, 1));
      });
    }
  });
});
