import { expect, test, type Page } from "@playwright/test";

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

  await expect(page.getByRole("heading", { level: 1, name: "Đặt lịch", exact: true })).toBeVisible();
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

async function pickScriptAboveOne(page: Page) {
  if (!(await page.locator('select[name="city"]').isVisible().catch(() => false))) return null;
  await page.locator('select[name="city"]').selectOption({ index: 1 });
  await page.locator('select[name="locationId"]').selectOption({ index: 1 });
  const scenario = page.locator('select[name="scenarioId"]');
  const range = /· (\d+)(?:–(\d+))? người$/;
  const labels = await scenario.locator("option").allTextContents();
  const index = labels.findIndex((label) => Number(label.match(range)?.[1] ?? 0) > 1);
  if (index < 0) return null;
  const [, min, max = min] = labels[index].match(range) ?? [];
  await scenario.selectOption({ index });
  return { min: Number(min), max: Number(max) };
}

const people = (from: number, to: number) => [
  "Chọn số người",
  ...Array.from({ length: to - from + 1 }, (_, i) => `${i + from} người`),
];

// BR-01c: a whole team books from the script's minimum; a guest opening a match may come alone,
// and leaves at least one seat for others to join.
test("a whole team picks from the script's minimum, while opening a match starts from one guest", async ({ page }) => {
  await page.goto("/dat-lich");
  const team = await pickScriptAboveOne(page);
  test.skip(!team, "No open location with a script whose minimum is above one");
  await expect(page.locator('select[name="playerCount"] option')).toHaveText(people(team!.min, team!.max));

  await page.goto("/dat-lich?mode=open");
  await expect(page.getByRole("heading", { name: "MỞ KÈO MỚI" })).toBeVisible();
  const open = await pickScriptAboveOne(page);
  await expect(page.locator('select[name="playerCount"] option')).toHaveText(people(1, open!.max - 1));
});

const GATHERING = /chưa có nhóm|đang gom \d+(\/\d+)?|đã đủ người/;

test("the location schedule says how far each slot's group has gathered", async ({ page }) => {
  await page.goto("/co-so");
  const firstLocation = await page.locator('a[href^="/co-so/"]').first().getAttribute("href").catch(() => null);
  test.skip(!firstLocation, "No location listed");
  await page.goto(firstLocation!);
  await expect(page.getByRole("heading", { name: "Ca sắp tới" })).toBeVisible();
  const pickLinks = page.getByRole("link", { name: "Chọn ca →" });
  test.skip(!(await pickLinks.count()), "No open slot at this location");

  for (const item of await page.locator("li", { has: pickLinks }).all()) await expect(item).toContainText(GATHERING);
});
