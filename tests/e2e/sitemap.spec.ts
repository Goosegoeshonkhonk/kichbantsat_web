import { expect, test } from "@playwright/test";

// A sitemap rendered at build time misses every script and post published after the deploy.
test("renders the sitemap when it is asked for, not once at build time", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("xml");
  expect(response.headers()["x-nextjs-cache"]).toBeUndefined();
});
