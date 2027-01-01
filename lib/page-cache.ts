import { CITY_COOKIE, readCity } from "@/contracts/city";

/**
 * Hands guests a copy of a page that was already built, so the Worker does not build it for every
 * view. Workers Free allows 10 ms of CPU per request; a page takes 40 to 600, and a busy minute gets
 * error 1102. Guest pages differ only by the chosen city, so one copy serves everyone in it.
 *
 * Plain TypeScript with the Cloudflare parts passed in, so worker.ts stays thin and tests need no Worker.
 */
export const RENDER_HEADER = "x-kbs-render";
const STATE = "x-kbs-cache";
const STORED_AT = "x-kbs-stored-at";
const OWN_CACHE_CONTROL = "x-kbs-own-cache-control";

/** In ms: hand out as is, hand out while the next one is built, and keep for when building fails. */
type Ages = { fresh: number; stale: number; rescue: number };
const CONTENT: Ages = { fresh: 60_000, stale: 10 * 60_000, rescue: 24 * 3_600_000 };
/** Open slots and groups. The booking itself checks the seats again, whatever the page showed. */
const SEATS: Ages = { fresh: 15_000, stale: 60_000, rescue: 10 * 60_000 };

const PAGES = new Map<string, Ages>([
  ...["/", "/sitemap.xml", "/tu-van", "/huong-dan-tan-thu", "/bang-xep-hang", "/hoi-dap", "/ve-chung-toi", "/coc-va-huy", "/chinh-sach-bao-mat"]
    .map((path): [string, Ages] => [path, CONTENT]),
  ["/dat-lich", SEATS],
  ["/ghep-keo", SEATS],
]);
const SECTIONS = /^\/(?:kich-ban|co-so|tin-tuc|doi-ngu-dm)(?:\/[a-z0-9-]+)?$/;
const AD_TAG = /^(?:utm_\w+|fbclid|gclid|ttclid|msclkid|igshid|zarsrc)$/;
const STAFF_COOKIE = /(?:^|;\s*)sb-[^=;]*auth-token/;

export type PageCacheDeps = {
  cache: { match(key: string): Promise<Response | undefined>; put(key: string, response: Response): Promise<void> };
  /** Builds the page in a separate invocation, so a build that is cut off does not take this one with it. */
  render(request: Request): Promise<Response>;
  defer(work: Promise<unknown>): void;
  now(): number;
  /** Changes with every deploy: an old page points at stylesheets the new deploy no longer has. */
  version: string;
};

/** Nothing on this site ends like this. Answering without building a page keeps the CPU for guests. */
export function isScannerPath(pathname: string): boolean {
  return /\.(?:php\d?|aspx?|jsp|cgi|env|sql|bak)$|^\/(?:wp-|\.env|\.git|xmlrpc|cgi-bin)/i.test(pathname);
}

function plan(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const { headers } = request;
  const cookie = headers.get("cookie") ?? "";
  if (headers.has(RENDER_HEADER) || headers.has("rsc") || STAFF_COOKIE.test(cookie)) return null;
  const url = new URL(request.url);
  const ages = PAGES.get(url.pathname) ?? (SECTIONS.test(url.pathname) ? CONTENT : undefined);
  if (!ages || url.searchParams.has("_rsc")) return null;
  for (const name of [...url.searchParams.keys()]) if (AD_TAG.test(name)) url.searchParams.delete(name);
  if (url.search.length > 200) return null;
  const city = readCity(cookie.match(new RegExp(`(?:^|;\\s*)${CITY_COOKIE}=([^;]*)`))?.[1]);
  return { ages, city, url };
}

const keepable = (response: Response) =>
  response.status === 200 && !response.headers.has("set-cookie") &&
  (response.headers.get("content-encoding") ?? "identity") === "identity" &&
  /^(?:text\/html|application\/xml)/.test(response.headers.get("content-type") ?? "");

function handOut(copy: Response, state: string, head: boolean): Response {
  const response = new Response(head ? null : copy.body, copy);
  response.headers.set("cache-control", copy.headers.get(OWN_CACHE_CONTROL) ?? "no-store");
  for (const name of [STORED_AT, OWN_CACHE_CONTROL, "age"]) response.headers.delete(name);
  response.headers.set(STATE, state);
  return response;
}

const building = new Map<string, number>();

/** The page for a guest, or null when the request is not for a shared guest page. */
export async function servePage(request: Request, deps: PageCacheDeps): Promise<Response | null> {
  const planned = plan(request);
  if (!planned) return null;
  const { ages, city, url } = planned;
  const head = request.method === "HEAD";

  const keyUrl = new URL(url);
  keyUrl.searchParams.sort();
  keyUrl.searchParams.set("__city", city ?? "");
  keyUrl.searchParams.set("__version", deps.version);
  const key = keyUrl.href;

  const render = async () => {
    const headers = new Headers({ accept: "text/html", "user-agent": "kichbansat-page-cache", [RENDER_HEADER]: "1" });
    if (city) headers.set("cookie", `${CITY_COOKIE}=${encodeURIComponent(city)}`);
    try {
      return await deps.render(new Request(url, { headers, redirect: "manual" }));
    } catch {
      return null;
    }
  };
  /** Keeps a whole page. A build that ran out of CPU can end half way with status 200. */
  const keep = async (response: Response) => {
    const text = await response.text();
    if (!/<\/(?:html|urlset)>\s*$/.test(text)) return null;
    const headers = new Headers(response.headers);
    headers.set(OWN_CACHE_CONTROL, headers.get("cache-control") ?? "no-store");
    headers.set("cache-control", `public, max-age=${ages.rescue / 1_000}`);
    headers.set(STORED_AT, String(deps.now()));
    headers.delete("vary");
    headers.delete("content-encoding");
    const copy = new Response(text, { headers });
    await deps.cache.put(key, copy.clone());
    return copy;
  };

  const copy = await deps.cache.match(key);
  const age = copy ? deps.now() - Number(copy.headers.get(STORED_AT)) : Infinity;

  if (copy && age <= ages.fresh) return handOut(copy, "HIT", head);

  if (copy && age <= ages.stale) {
    if (deps.now() - (building.get(key) ?? -Infinity) > 15_000) {
      building.set(key, deps.now());
      deps.defer(render()
        .then((next) => next && keepable(next) ? keep(next) : null)
        .catch((error) => console.error("Could not refresh a guest page", url.pathname, error))
        .finally(() => building.delete(key)));
    }
    return handOut(copy, "STALE", head);
  }

  if (copy && age <= ages.rescue) {
    const next = await render();
    // Gone, moved or hidden since: the old copy must not hide that.
    if (next && next.status < 500 && !keepable(next)) return next;
    const whole = next && next.status < 500 ? await keep(next).catch(() => null) : null;
    return whole ? handOut(whole, "MISS", head) : handOut(copy, "FALLBACK", head);
  }

  let response = await render();
  if (!response || response.status >= 500) response = (await render()) ?? response;
  if (!response) {
    return new Response("Web đang bận, bạn thử lại sau vài giây nhé.", {
      status: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "retry-after": "5" },
    });
  }
  if (!keepable(response) || !response.body) return response;
  const [toGuest, toKeep] = response.body.tee();
  deps.defer(keep(new Response(toKeep, response)).catch((error) => console.error("Could not keep a guest page", url.pathname, error)));
  const first = new Response(head ? null : toGuest, response);
  if (head) deps.defer(toGuest.cancel());
  first.headers.set(STATE, "MISS");
  return first;
}
