import { afterEach, expect, it, vi } from "vitest";
import { publicPage, siteOrigin, siteSchema } from "@/lib/seo";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({
  unstable_cache: (read: () => Promise<unknown>) => {
    let kept: Promise<unknown> | undefined;
    return () => (kept ??= read());
  },
}));
const readScenarios = vi.hoisted(() => vi.fn(async () => [{ slug: "vu-nha-quan" }]));
const available = { profileIds: ["dm-test"], "ghep-keo": true, "doi-ngu-dm": true, "bang-xep-hang": true };
vi.mock("@/modules/booking", () => ({ communityIndex: async () => available }));
vi.mock("@/modules/content", () => ({
  getPublicScenarios: readScenarios,
  // content-data.ts wraps these too; the sitemap never calls them.
  getPublicScenario: vi.fn(),
  getPublicContentPage: vi.fn(),
  getPublicLocation: vi.fn(),
  getPublicNewsPost: vi.fn(),
  getPublicLocations: async () => [],
  getPublicFaq: async () => [],
  getPublicNews: async () => [{ slug: "bai-moi" }],
  getPublicContentPages: async () =>
    ["ve-chung-toi", "dat-lich", "tu-van", "admin", "tin-tuc", "../tra-cuu"].map((slug) => ({ slug })),
}));
afterEach(() => vi.unstubAllEnvs());

it("keeps preview builds out of search results", async () => {
  for (const base of ["", "invalid", "http://localhost:3000", "https://demo.workers.dev", "https://example.org/a"]) {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", base);
    expect(siteOrigin()).toBeUndefined();
    expect(siteSchema()).toBeNull();
    expect(publicPage("/", "X", "KBS").robots).toMatchObject({ index: false });
    expect(await sitemap()).toEqual([]);
    expect(robots().sitemap).toBeUndefined();
  }
});

it("uses one HTTPS origin for every published path and omits placeholders", async () => {
  const base = "https://kichbansat.vn";
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", base + "/");
  expect(robots().sitemap).toBe(base + "/sitemap.xml");
  expect(siteSchema()?.["@graph"][0].url).toBe(base);
  const paths = [
    "/",
    "/huong-dan-tan-thu",
    "/ghep-keo",
    "/doi-ngu-dm",
    "/bang-xep-hang",
    "/doi-ngu-dm/dm-test",
    "/kich-ban",
    "/kich-ban/vu-nha-quan",
    "/tin-tuc",
    "/tin-tuc/bai-moi",
    "/ve-chung-toi",
  ];
  const links = paths.map((path) => publicPage(path, "X", "KBS").alternates?.canonical);
  expect(links).toEqual(paths.map((path) => base + path));
  expect((await sitemap()).map((item) => item.url)).toEqual(links);
});

it("omits empty community pages and private advisor results", async () => {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://kbs.example.org");
  const saved = { ...available };
  try {
    Object.assign(available, { "ghep-keo": false, "doi-ngu-dm": false, "bang-xep-hang": false });
    const urls = (await sitemap()).map((item) => item.url);
    expect(urls).toContain("https://kbs.example.org/kich-ban");
    expect(urls.some((url) => /ghep-keo|doi-ngu-dm|bang-xep-hang|tu-van/.test(url))).toBe(false);
  } finally {
    Object.assign(available, saved);
  }
});

it("does not publish a sitemap for a preview served on a custom domain", async () => {
  vi.stubEnv("APP_ENV","preview");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL","https://beta.kichbansat.vn");
  expect(await sitemap()).toEqual([]);
  expect(robots().rules).toEqual([{userAgent:"*",disallow:"/"}]);
});

it("fails closed if a production build lacks its canonical domain", () => {
  vi.stubEnv("APP_ENV","production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL","https://example.workers.dev");
  expect(robots().rules).toEqual([{userAgent:"*",disallow:"/"}]);
});

// Each uncached read opens its own database connection on the Worker, and the pool holds five.
it("shares the guest pages' cached lists instead of reading the database for every crawler", async () => {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://kichbansat.vn");
  readScenarios.mockClear();
  await sitemap();
  await sitemap();
  expect(readScenarios.mock.calls.length).toBeLessThanOrEqual(1);
});
