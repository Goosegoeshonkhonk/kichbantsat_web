import { expect, test } from "@playwright/test";

test("an unknown address shows the Vietnamese not-found state and is excluded from search", async ({ page }) => {
  const response = await page.goto("/trang-khong-ton-tai");
  // With Next.js 16 Cache Components, a request-time notFound() can render after
  // the response stream starts. In that case Next returns 200 and includes noindex.
  expect([200, 404]).toContain(response?.status());
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Không tìm thấy trang");
  await expect(page.getByRole("link", { name: "Về trang chủ", exact: true })).toHaveAttribute("href", "/");
  await expect(page.getByText("This page could not be found")).toHaveCount(0);
  await expect(page.locator('head meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  expect(await page.evaluate(() => document.documentElement.lang)).toBe("vi");
});
