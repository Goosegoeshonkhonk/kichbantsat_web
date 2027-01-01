import { readFileSync, readdirSync, statSync } from "node:fs";
import { expect, it } from "vitest";

const headers = readFileSync("public/_headers", "utf8");
const rule = (path: string) => headers.split(/\n(?=\/)/).find((block) => block.startsWith(path + "\n"));

it("lets browsers keep files whose name changes with their content", () => {
  expect(rule("/_next/static/*")).toContain("Cache-Control: public, max-age=31536000, immutable");
});

it("keeps artwork for a day, because its name stays the same when it changes", () => {
  for (const path of ["/covers/*", "/illustrations/*"]) expect(rule(path)).toContain("Cache-Control: public, max-age=86400");
  // Cloudflare joins the values of overlapping rules, so one path may match only one rule.
  expect(rule("/covers/menu/*")).toBeUndefined();
});

// The cover is the largest thing on a script's page and on the first shelf.
it("keeps every menu cover light enough for a phone", () => {
  const heavy = readdirSync("public/covers/menu").filter((name) => statSync("public/covers/menu/" + name).size > 90 * 1024);
  expect(heavy).toEqual([]);
});
