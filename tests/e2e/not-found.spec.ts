import { expect, test } from "@playwright/test";

test("an unknown address shows a Vietnamese 404 with a way home", async ({ page }) => {
  const response = await page.goto("/trang-khong-ton-tai");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Không tìm thấy trang");
  await expect(page.getByRole("link", { name: "Về trang chủ" })).toHaveAttribute("href", "/");
  await expect(page.getByText("This page could not be found")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.lang)).toBe("vi");
});
