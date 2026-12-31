import { expect, test, vi } from "vitest";

const publishedAt = new Date("2026-12-31T05:00:00.000Z");
const post = { slug: "tin-dau-tien", title: "Tin đầu tiên", publishedAt };

// unstable_cache stores its result as JSON, so every cache hit returns dates as strings.
vi.mock("next/cache", () => ({
  unstable_cache:
    (read: (...args: unknown[]) => Promise<unknown>) =>
    async (...args: unknown[]) =>
      JSON.parse(JSON.stringify(await read(...args)) ?? "null"),
}));
const empty = async () => null;
vi.mock("@/modules/content", () => ({
  getPublicScenarios: empty,
  getPublicScenario: empty,
  getPublicLocations: empty,
  getPublicLocation: empty,
  getPublicContentPage: empty,
  getPublicFaq: empty,
  getPublicNews: async () => [post],
  getPublicNewsPost: async (slug: string) => (slug === post.slug ? post : null),
}));

const { getCachedPublicNews, getCachedPublicNewsPost } = await import("@/app/(khach)/content-data");

test("cached news keeps its publish date as a Date, so /tin-tuc can format it", async () => {
  expect((await getCachedPublicNews())[0].publishedAt).toEqual(publishedAt);
});

test("a cached news post keeps its publish date, and an unknown one stays empty", async () => {
  expect((await getCachedPublicNewsPost(post.slug))?.publishedAt).toEqual(publishedAt);
  expect(await getCachedPublicNewsPost("khong-co")).toBeNull();
});
