import { beforeEach, describe, expect, it, vi } from "vitest";
import { isScannerPath, RENDER_HEADER, servePage } from "@/lib/page-cache";
import nextConfig from "@/next.config";

const site = "https://kichbansat.vn";
const second = 1_000, minute = 60 * second, hour = 60 * minute;
const page = (text: string, init: ResponseInit = {}) => new Response(`<!DOCTYPE html><html><body>${text}</body></html>`, {
  ...init, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", vary: "rsc", "x-frame-options": "DENY", ...init.headers },
});

let now: number;
let stored: Map<string, Response>;
let later: Promise<unknown>[];
let render: ReturnType<typeof vi.fn<(request: Request) => Promise<Response>>>;

beforeEach(() => {
  now = Date.UTC(2027, 0, 2);
  stored = new Map();
  later = [];
  let count = 0;
  render = vi.fn(async () => page("lượt " + ++count));
});

const get = async (path: string, init: RequestInit = {}, version = "v1") => {
  const response = await servePage(new Request(site + path, init), {
    version, render, now: () => now, defer: (work) => { later.push(work); },
    cache: {
      match: async (key) => stored.get(String(key))?.clone(),
      put: async (key, response) => { stored.set(String(key), response); },
    },
  });
  if (!response) return null;
  const body = await response.text();
  await Promise.all(later.splice(0));
  return { body, state: response.headers.get("x-kbs-cache"), status: response.status, headers: response.headers };
};
const withCity = (city: string) => ({ headers: { cookie: "kbs-city=" + encodeURIComponent(city) } });

describe("what a guest gets", () => {
  it("builds a page once and hands the same copy to the next guests", async () => {
    expect(await get("/")).toMatchObject({ state: "MISS", status: 200 });
    const again = await get("/");
    expect(again).toMatchObject({ state: "HIT", status: 200 });
    expect(again!.body).toContain("lượt 1");
    expect(render).toHaveBeenCalledTimes(1);
  });

  it("keeps the page's own headers, and its bookkeeping to itself", async () => {
    await get("/");
    const { headers } = (await get("/"))!;
    expect(headers.get("cache-control")).toBe("private, no-store");
    expect(headers.get("x-frame-options")).toBe("DENY");
    expect([...headers.keys()].filter((name) => name.startsWith("x-kbs-"))).toEqual(["x-kbs-cache"]);
  });

  it("hands out an ageing copy at once and builds the next one afterwards", async () => {
    await get("/kich-ban");
    now += 2 * minute;
    expect(await get("/kich-ban")).toMatchObject({ state: "STALE", body: expect.stringContaining("lượt 1") });
    expect(await get("/kich-ban")).toMatchObject({ state: "HIT", body: expect.stringContaining("lượt 2") });
  });

  it("does not hand out an old copy while a new one can be built", async () => {
    await get("/");
    now += 11 * minute;
    expect(await get("/")).toMatchObject({ state: "MISS", body: expect.stringContaining("lượt 2") });
  });

  it("drops seat counts sooner than other pages", async () => {
    for (const path of ["/dat-lich", "/ghep-keo"]) {
      await get(path);
      now += 50 * second;
      expect((await get(path))!.state).toBe("STALE");
      now += 61 * second;
      expect((await get(path))!.state).toBe("MISS");
    }
  });

  it("keeps a page the framework labels as not compressed, but never a compressed one", async () => {
    render.mockImplementation(async () => page("x", { headers: { "content-encoding": "identity" } }));
    await get("/");
    const again = (await get("/"))!;
    expect(again.state).toBe("HIT");
    expect(again.headers.get("content-encoding")).toBeNull();
    render.mockImplementation(async () => page("x", { headers: { "content-encoding": "gzip" } }));
    await get("/co-so");
    expect((await get("/co-so"))!.state).not.toBe("HIT");
  });

  it("answers HEAD without a body", async () => {
    expect(await get("/", { method: "HEAD" })).toMatchObject({ status: 200, body: "" });
  });
});

describe("when a page cannot be built", () => {
  const failures: [string, () => Promise<Response>][] = [
    ["is refused by Cloudflare", async () => new Response("Error 1102", { status: 503 })],
    ["throws", async () => { throw new Error("Worker exceeded CPU time limit."); }],
    ["is cut off half way", async () => new Response("<!DOCTYPE html><html><body>nửa", { headers: { "content-type": "text/html" } })],
  ];
  it.each(failures)("shows the last good copy when it %s", async (_, fail) => {
    await get("/");
    now += 3 * hour;
    render.mockImplementation(fail);
    expect(await get("/")).toMatchObject({ state: "FALLBACK", status: 200, body: expect.stringContaining("lượt 1") });
    now += 24 * hour;
    expect((await get("/"))?.state).not.toBe("FALLBACK");
  });

  it("tries once more when there is no copy", async () => {
    render.mockImplementationOnce(failures[1][1]);
    expect(await get("/")).toMatchObject({ state: "MISS", status: 200 });
    expect(render).toHaveBeenCalledTimes(2);
  });

  it("says so honestly when nothing works, and keeps nothing", async () => {
    render.mockImplementation(failures[0][1]);
    expect((await get("/"))!.status).toBe(503);
    render.mockImplementation(failures[1][1]);
    expect((await get("/"))!.status).toBe(503);
    render.mockImplementation(failures[2][1]);
    await get("/");
    expect(stored.size).toBe(0);
  });

  it("does not show old seat counts for hours", async () => {
    await get("/dat-lich");
    now += 11 * minute;
    render.mockImplementation(failures[0][1]);
    expect((await get("/dat-lich"))!.status).toBe(503);
  });
});

describe("what is kept apart", () => {
  it("keeps one copy for each city", async () => {
    await get("/", withCity("Hà Nội"));
    expect((await get("/", withCity("Hải Phòng")))!.state).toBe("MISS");
    expect((await get("/"))!.state).toBe("MISS");
    expect((await get("/", withCity("Hà Nội")))!.state).toBe("HIT");
    expect(render.mock.calls[0][0].headers.get("cookie")).toBe("kbs-city=" + encodeURIComponent("Hà Nội"));
  });

  it("treats a made-up city as no city", async () => {
    await get("/");
    expect((await get("/", withCity("Đà Lạt")))!.state).toBe("HIT");
    expect((await get("/", { headers: { cookie: "kbs-city=%E0%A4%A" } }))!.state).toBe("HIT");
  });

  it("builds the shared copy without anything personal", async () => {
    await get("/", { headers: { cookie: "theo-doi=abc; kbs-city=B%E1%BA%AFc%20Ninh", authorization: "Bearer x", "x-forwarded-for": "1.2.3.4" } });
    const { headers } = render.mock.calls[0][0];
    expect(headers.get("cookie")).toBe("kbs-city=" + encodeURIComponent("Bắc Ninh"));
    expect([...headers.keys()].sort()).toEqual(["accept", "cookie", "user-agent", RENDER_HEADER]);
  });

  it("builds the shared copy with the title in the head, where Facebook and Zalo look for it", async () => {
    await get("/");
    const agent = render.mock.calls[0][0].headers.get("user-agent");
    expect(agent).toBeTruthy();
    expect(nextConfig.htmlLimitedBots?.test(agent!)).toBe(true);
  });

  it("starts over after a deploy, because old pages point at files that are gone", async () => {
    await get("/");
    expect((await get("/", {}, "v2"))!.state).toBe("MISS");
  });

  it("separates real filters, and ignores advertising tags", async () => {
    await get("/kich-ban?bo=moi");
    expect((await get("/kich-ban?bo=hot"))!.state).toBe("MISS");
    expect((await get("/kich-ban?fbclid=abc&bo=moi&utm_source=fb"))!.state).toBe("HIT");
    expect(render.mock.calls.map(([request]) => request.url)).toEqual([site + "/kich-ban?bo=moi", site + "/kich-ban?bo=hot"]);
  });
});

describe("what is left alone", () => {
  it.each([
    ["a guest's booking", "/dat-cho/ABC123", {}],
    ["a booking lookup", "/tra-cuu", {}],
    ["the admin pages", "/admin/noi-dung", {}],
    ["the staff pages", "/nhan-vien", {}],
    ["an API", "/api/health", {}],
    ["a sent form", "/dat-lich", { method: "POST", body: "x" }],
    ["a page part the framework asks for", "/", { headers: { rsc: "1" } }],
    ["a page part with a framework tag", "/?_rsc=abc", {}],
    ["a very long query", "/kich-ban?tim=" + "a".repeat(300), {}],
    ["signed-in staff, who must see their edits", "/", { headers: { cookie: "sb-abc-auth-token.0=xyz" } }],
    ["the build of a page itself", "/", { headers: { [RENDER_HEADER]: "1" } }],
  ] as [string, string, RequestInit][])("%s", async (_, path, init) => {
    expect(await get(path, init)).toBeNull();
    expect(render).not.toHaveBeenCalled();
  });

  it("never keeps a page that sets a cookie, moved, or was not found", async () => {
    for (const response of [() => page("x", { headers: { "set-cookie": "a=1" } }), () => new Response(null, { status: 307, headers: { location: "/" } }), () => page("không có", { status: 404 })]) {
      render.mockImplementation(async () => response());
      await get("/kich-ban/la");
      expect(stored.size).toBe(0);
    }
  });
});

it("knows the addresses that only scanners ask for", () => {
  for (const path of ["/wp-login.php", "/wp-admin/", "/.env", "/.git/config", "/xmlrpc.php", "/backup.sql", "/cgi-bin/x"]) expect(isScannerPath(path), path).toBe(true);
  for (const path of ["/", "/kich-ban/1-gio-30", "/.well-known/security.txt", "/sitemap.xml", "/robots.txt", "/ve-chung-toi"]) expect(isScannerPath(path), path).toBe(false);
});
