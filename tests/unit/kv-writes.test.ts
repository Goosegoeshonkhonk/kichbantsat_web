import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { CITY_OPTIONS } from "@/contracts/city";

// Workers KV on the free plan takes 1,000 writes a day for the whole account, and every entry
// unstable_cache stores is one write. This stand-in stores the way Next does: JSON, and nothing
// when the read throws.
const store = new Map<string, string>();
const optionsByKey = new Map<string, { revalidate: number; tags: string[] }>();
vi.mock("next/cache", () => ({
  unstable_cache: (read: (...args: unknown[]) => Promise<unknown>, key: string[], options: { revalidate: number; tags: string[] }) => {
    optionsByKey.set(key[0], options);
    return async (...args: unknown[]) => {
      const id = JSON.stringify([key, args]);
      if (!store.has(id)) store.set(id, JSON.stringify(await read(...args)));
      return JSON.parse(store.get(id)!);
    };
  },
}));
const bySlug = async (slug: string) => {
  if (slug === "db-loi") throw new Error("connection lost");
  return slug === "co-that" ? { slug, publishedAt: null } : null;
};
vi.mock("@/modules/content", () => ({
  getHomeData: vi.fn(),
  getPublicScenarios: vi.fn(),
  getPublicScenario: bySlug,
  getPublicLocations: vi.fn(),
  getPublicLocation: bySlug,
  getPublicNews: vi.fn(),
  getPublicNewsPost: bySlug,
  getPublicContentPage: bySlug,
  getPublicFaq: vi.fn(),
}));
vi.mock("@/modules/booking", () => ({ discoveryData: vi.fn() }));
vi.mock("@/lib/city", () => ({ getSelectedCity: vi.fn() }));

const content = await import("@/app/(khach)/content-data");
await import("@/app/(khach)/discovery");

describe.each([
  ["script", content.getCachedPublicScenario],
  ["location", content.getCachedPublicLocation],
  ["news post", content.getCachedPublicNewsPost],
  ["info page", content.getCachedPublicContentPage],
])("a %s address", (_, read) => {
  beforeEach(() => store.clear());

  test("that does not exist is answered without storing anything", async () => {
    expect(await read("wp-login")).toBeNull();
    expect(store.size).toBe(0);
  });

  test("that exists is stored once", async () => {
    expect(await read("co-that")).toMatchObject({ slug: "co-that" });
    await read("co-that");
    expect(store.size).toBe(1);
  });

  test("keeps a database error an error, not a missing page", async () => {
    await expect(read("db-loi")).rejects.toThrow("connection lost");
  });
});

test("a built-in info page without content yet is stored once: the home page asks for it on every visit", async () => {
  store.clear();
  expect(await content.getCachedPublicContentPage("ve-chung-toi")).toBeNull();
  await content.getCachedPublicContentPage("ve-chung-toi");
  expect(store.size).toBe(1);
});

test("the city catalogue cannot use up the day's writes on its own", () => {
  const { revalidate } = optionsByKey.get("city-catalog-v1")!;
  const copies = CITY_OPTIONS.length + 1; // one per city, one for "all cities"
  expect((copies * 86_400) / revalidate).toBeLessThanOrEqual(200);
});

describe("a Worker build", () => {
  test("leaves this machine's cached reads out of the upload and keeps the prerendered pages", async () => {
    const { dropCachedReads } = await import("@/scripts/drop-cached-reads.mjs");
    const output = await mkdtemp(path.join(tmpdir(), "kbs-open-next-"));
    try {
      await mkdir(path.join(output, "cache/__fetch/build-1"), { recursive: true });
      await writeFile(path.join(output, "cache/__fetch/build-1/abc"), "{}");
      await mkdir(path.join(output, "cache/build-1"), { recursive: true });
      await writeFile(path.join(output, "cache/build-1/index.cache"), "{}");
      expect(await dropCachedReads(output)).toBe(1);
      expect(await readdir(path.join(output, "cache"))).toEqual(["build-1"]);
      expect(await readdir(path.join(output, "cache/build-1"))).toEqual(["index.cache"]);
      expect(await dropCachedReads(output)).toBe(0);
    } finally {
      await rm(output, { recursive: true, force: true });
    }
  });
});
