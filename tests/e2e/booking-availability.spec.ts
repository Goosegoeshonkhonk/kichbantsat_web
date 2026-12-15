import { expect, test } from "@playwright/test";

test("booking page guides guests when no location is open", async ({ page }) => {
  await page.goto("/dat-lich");

  const emptyState = page.getByRole("heading", { name: "Chưa có cơ sở mở đặt lịch trực tuyến" });
  // The page introduction is streamed before live availability has loaded.
  await expect(emptyState.or(page.locator('select[name="locationId"]'))).toBeVisible();
  if (await emptyState.isVisible().catch(() => false)) {
    await expect(page.getByRole("link", { name: /Nhắn tiệm qua Facebook/ })).toHaveAttribute("href", "https://www.facebook.com/kichbansat");
    await expect(page.locator("main form")).toHaveCount(0);
    return;
  }

  await expect(page.getByRole("heading", { name: "Đặt lịch vào vai" })).toBeVisible();
  await expect(page.locator('select[name="locationId"]')).toBeVisible();
});
