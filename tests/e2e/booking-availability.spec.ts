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

test("a group smaller than the script's minimum can still book and is told the shop matches them with others", async ({ page }) => {
  await page.goto("/dat-lich");
  const selects = page.locator("form select");
  test.skip(!(await selects.first().isVisible().catch(() => false)), "No location open for booking");

  await selects.nth(0).selectOption({ index: 1 });
  await page.locator('select[name="locationId"]').selectOption({ index: 1 });
  const scenario = page.locator('select[name="scenarioId"]');
  const range = /· (\d+)(?:–(\d+))? người$/;
  const labels = await scenario.locator("option").allTextContents();
  const index = labels.findIndex((label) => Number(label.match(range)?.[1] ?? 0) > 1);
  test.skip(index < 0, "No script with a minimum above one at this location");
  const [, min, max = min] = labels[index].match(range) ?? [];
  await scenario.selectOption({ index });

  const size = page.locator('select[name="playerCount"]');
  await expect(size.locator("option")).toHaveText(["Chọn số người", ...Array.from({ length: Number(max) }, (_, i) => `${i + 1} người`)]);
  const hint = page.getByText(`Quán ghép bạn với khách khác tới đủ ${min} người`);
  await size.selectOption("1");
  await expect(hint).toBeVisible();
  await size.selectOption(min);
  await expect(hint).toHaveCount(0);
});
