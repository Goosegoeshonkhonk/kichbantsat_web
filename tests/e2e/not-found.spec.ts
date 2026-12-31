import { expect, test } from "@playwright/test";

test("an unknown address shows the Vietnamese not-found state and is excluded from search", async ({ page }) => {
  const response = await page.goto("/trang-khong-ton-tai");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Không tìm thấy trang");
  const home = page.getByRole("link", { name: "Về trang chủ", exact: true });
  await expect(home).toHaveAttribute("href", "/");
  // The page once lost its styles: a link in plain text is too small to tap (DESIGN.md: 44 px).
  expect((await home.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect(page.getByText("This page could not be found")).toHaveCount(0);
  await expect(page.locator('head meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  expect(await page.evaluate(() => document.documentElement.lang)).toBe("vi");
});

// A Suspense boundary above the page, such as a loading.tsx in app/(khach), sends 200 before notFound()
// can run, so each address below would answer 200 with the not-found text. /dat-lich is left out on
// purpose: it streams while the slots load, so an unknown kich-ban or co-so there keeps 200 and noindex.
for (const path of [
  "/kich-ban/khong-co",
  "/co-so/khong-co",
  "/tin-tuc/khong-co",
  "/doi-ngu-dm/khong-co",
  "/dat-cho/khong-co",
]) {
  test(`${path} answers 404`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(404);
  });
}
