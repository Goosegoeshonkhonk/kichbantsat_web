// Read-only smoke test against the public deployment, after the custom domain is attached.
import { siteOrigin } from "../lib/seo.ts";

const base = siteOrigin(process.argv[2]);
if (!base) throw new Error("Use node scripts/check-public-seo.mjs https://<public-host>");
async function read(path) {
  const res = await fetch(base + path, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(path + " HTTP " + res.status);
  if (/noindex|none/i.test(res.headers.get("x-robots-tag") || "")) throw new Error("X-Robots-Tag blocks " + path);
  return res.text();
}
const robots = await read("/robots.txt");
if (!robots.includes("Sitemap: " + base + "/sitemap.xml") || /^Disallow:\s*\/\s*$/im.test(robots)) {
  throw new Error("Check public robots.txt and build-time NEXT_PUBLIC_SITE_URL");
}
const xml = await read("/sitemap.xml");
const links = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
if (!links.includes(base + "/") || new Set(links).size !== links.length) throw new Error("Empty, wrong or duplicate sitemap links");
// The library lists every published script, so a script missing here means the sitemap is out of date.
const library = [...(await read("/kich-ban")).matchAll(/href="(\/kich-ban\/[a-z0-9-]+)"/g)].map(m => base + m[1]);
const missing = [...new Set(library)].filter(link => !links.includes(link));
if (!library.length || missing.length) throw new Error("Sitemap is missing " + (missing.join(", ") || "the script library"));
// Hashed files never change under the same name, so returning guests must not ask for them again.
const hashed = (await read("/")).match(/\/_next\/static\/[^"]+\.css/)?.[0];
const keep = hashed && (await fetch(base + hashed, { method: "HEAD", signal: AbortSignal.timeout(15000) })).headers.get("cache-control");
if (!/immutable/.test(keep || "")) throw new Error("Hashed files are not cached for good: " + (keep || "no stylesheet found"));
const samples = new Map();
for (const link of links) {
  const url = new URL(link);
  if (url.origin !== base || url.search || url.hash || /^\/(admin|nhan-vien|api|tra-cuu|dat-cho|dat-lich)(\/|$)/.test(url.pathname)) throw new Error("Unexpected sitemap entry " + link);
  const key = url.pathname.split("/").length > 2 ? url.pathname.split("/")[1] + "/*" : url.pathname;
  if (!samples.has(key)) samples.set(key,url.pathname);
}
for (const path of samples.values()) {
  const html = await read(path);
  const canonical = (html.match(/<link\b[^>]*>/gi) || []).filter(tag => /rel="canonical"/i.test(tag));
  const href = canonical[0]?.match(/\shref="([^"]+)"/i)?.[1];
  if (canonical.length !== 1 || (href !== base + path && !(path === "/" && href === base))) throw new Error("Canonical mismatch " + path);
  if (/<meta[^>]*name="(?:robots|googlebot)"[^>]*content="[^"]*(?:noindex|none)/i.test(html)) throw new Error("Indexing blocked " + path);
  if (!/<title>[^<]+<\/title>/i.test(html) || !/<h1\b/i.test(html)) throw new Error("Missing title or heading " + path);
  console.log("OK", path);
}
console.log(links.length, "sitemap entries,", samples.size, "pages sampled");
