import { expect, test } from "@playwright/test";

test("shows the shop's mark, not the framework's", async ({ page, request }) => {
  await page.goto("/");
  const icon = page.locator('link[rel="icon"][sizes="192x192"]');
  await expect(icon).toHaveCount(1);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  expect((await request.get((await icon.getAttribute("href"))!)).headers()["content-type"]).toBe("image/png");
});

// The Vietnamese files hold every letter the site writes. latin-ext repeats some of them.
test("does not download a second font file for the same Vietnamese letters", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => { if (request.resourceType() === "font") fonts.push(request.url()); });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(fonts.some((url) => url.includes("vietnamese"))).toBe(true);
  expect(fonts.filter((url) => url.includes("latin-ext"))).toEqual([]);
});

test("lets a guest tap the hotline to call", async ({ page }) => {
  await page.goto("/");
  const hotline = page.getByRole("contentinfo").getByText(/Hotline/);
  test.skip(!(await hotline.count()), "The dev site has no hotline");
  await expect(hotline.getByRole("link")).toHaveAttribute("href", /^tel:\+?\d+$/);
});
