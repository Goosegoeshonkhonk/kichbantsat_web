import { expect, test } from "@playwright/test";

test("booking page guides guests when no location is open", async ({ page }) => {
  await page.goto("/dat-lich");

  const emptyState = page.getByRole("heading", { name: "Chưa có cơ sở mở đặt lịch trực tuyến" });
  if (await emptyState.isVisible().catch(() => false)) {
    await expect(page.getByRole("link", { name: /Nhắn tiệm qua Facebook/ })).toHaveAttribute("href", "https://www.facebook.com/kichbansat");
    await expect(page.locator("form")).toHaveCount(0);
    return;
  }

  await expect(page.getByRole("heading", { name: "Đặt lịch vào vai" })).toBeVisible();
  await expect(page.locator('select[name="locationId"]')).toBeVisible();
});

test("booking starts from the city the guest already chose in the header", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "kbs-city", value: encodeURIComponent("Hà Nội"), url: baseURL ?? "http://localhost:3000" }]);
  await page.goto("/dat-lich");

  const citySelect = page.getByRole("combobox", { name: /thành phố|Hà Nội/i }).first();
  test.skip(!(await citySelect.isVisible().catch(() => false)), "No location open for booking");
  test.skip(!(await citySelect.locator("option", { hasText: "Hà Nội" }).count()), "No open location in Hà Nội");

  await expect(citySelect).toHaveValue("Hà Nội");
  await expect(page.locator('select[name="locationId"] option', { hasText: "Nguyễn Huệ" })).toHaveCount(0);
});
