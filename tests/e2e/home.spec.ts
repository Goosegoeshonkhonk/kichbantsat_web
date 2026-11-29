import { expect, test } from "@playwright/test";

// Pages the home page links to that later milestones build (M2 web khách, M3 đặt lịch). Next
// prefetches visible links, so until then those requests 404. Any other 404 fails the test.
const NOT_BUILT_YET = /^\/(kich-ban|tin-tuc|ve-chung-toi|dat-lich|hoi-dap|coc-va-huy)(\/|$)/;

test("home page lists the published scenarios from the database", async ({ page }) => {
  const errors: string[] = [];
  const missing: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    const path = new URL(r.url()).pathname;
    if (r.status() >= 400 && !NOT_BUILT_YET.test(path)) missing.push(`${r.status()} ${path}`);
  });

  await page.goto("/");

  // The headline is the prototype's copy (spec 5.4); the brand lives in the header logo.
  await expect(page.locator("h1")).toContainText("Tối nay,");
  await expect(page.locator("h1")).toContainText("là ai?");
  await expect(page.getByRole("banner")).toContainText("Kịch Bản Sát");
  await expect(page.getByTestId("script-card")).toHaveCount(6);

  // The CSS modules are really applied (a bundler rule once turned them into unscoped CSS).
  expect(await page.getByRole("banner").evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
  expect(await page.getByTestId("script-card").first().evaluate((el) => getComputedStyle(el).display)).toBe("grid");
  expect(await page.getByTestId("script-card").first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    "rgb(236, 230, 217)",
  );

  const nienLuan = page.getByTestId("script-card").filter({ hasText: "Niên Luân" });
  await expect(nienLuan).toContainText("Kịch bản top 1 suy luận logic");
  await expect(nienLuan).toContainText("229.000đ");
  await expect(nienLuan.getByRole("link", { name: /Đọc hồ sơ/ })).toHaveAttribute("href", "/kich-ban/nien-luan");

  // Every cover image actually loads (they are lazy, so scroll each into view first).
  for (const img of await page.getByTestId("script-card").locator("img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }

  expect(await page.evaluate(() => document.documentElement.lang)).toBe("vi");
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
  expect(missing).toEqual([]);
});
