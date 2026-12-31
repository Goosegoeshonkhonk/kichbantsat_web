import { expect, test } from "@playwright/test";

test("match tickets keep their script, aspect ratio and seats on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/ghep-keo");
  await page.getByRole("button", { name: "Sắp đủ" }).click();
  await expect(page.locator('button[value="missing"]')).toHaveAttribute("aria-pressed", "true");
  await expect(
    page
      .locator(".ticket")
      .first()
      .or(page.getByText(/Chưa có kèo phù hợp/)),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const cards = page.locator(".ticket");
  // "Sắp đủ" orders by seats not yet confirmed; a full group stays listed without a join link.
  let previous = 0;
  for (const card of await cards.all()) {
    await expect(card.locator("h3")).toHaveText(/\S/);
    await expect(card.locator("img")).toHaveCSS("object-fit", "cover");
    const [, confirmed, max] = (await card.locator(".stub").innerText()).match(/(\d+)\/(\d+) đã xác nhận/) ?? [];
    const missing = Number(max) - Number(confirmed);
    expect(missing).toBeGreaterThanOrEqual(0);
    expect(missing).toBeGreaterThanOrEqual(previous);
    previous = missing;
  }
  const joinable = cards.filter({ has: page.locator(".stub a") });
  if (await joinable.count()) {
    const first = joinable.first();
    const title = await first.locator("h3").innerText();
    const href = await first.locator(".stub a").getAttribute("href");
    const slot = new URL(href!, page.url()).searchParams.get("slot")!;
    await first.locator(".stub a").click();
    await expect(page.locator('select[name="slotId"]')).toHaveValue(slot);
    await expect(page.locator('select[name="scenarioId"] option:checked')).toContainText(title);
    for (const field of ["city", "locationId", "scenarioId"]) {
      await expect(page.locator(`main select[name="${field}"] option`)).toHaveCount(1);
    }
  }
});

test("DM booking preserves the selected profile and script", async ({ page }) => {
  await page.goto("/doi-ngu-dm");
  const note = page.locator(".host .note").first();
  await expect(note.or(page.getByText(/Chưa có hồ sơ DM/))).toBeVisible();
  if (!(await note.count())) return;
  const title = (await note.locator('a[href^="/kich-ban/"]').innerText()).replace(/\s*↗$/, "");
  expect(title).toMatch(/\S/);
  const href = await note.locator(".choose").getAttribute("href");
  const id = new URL(href!, page.url()).searchParams.get("dm")!;
  await note.locator(".choose").click();
  await expect(page.locator('select[name="dm"]')).toHaveValue(id);
  await expect(page.locator('select[name="scenarioId"] option:checked')).toContainText(title);
});

test("advisor respects time limits and can restart on a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  await page.getByRole("link", { name: /Gợi ý kịch bản/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Gợi ý kịch bản" })).toBeVisible();
  await page.getByLabel("0–2").check();
  // The time field starts at the shortest script, so a guest cannot ask for a session no script fits.
  const minutes = page.locator('[name="phut"]');
  const shortest = Number(await minutes.getAttribute("min"));
  await minutes.fill(String(shortest - 1));
  expect(await minutes.evaluate((el: HTMLInputElement) => el.validity.rangeUnderflow)).toBe(true);
  await minutes.fill(String(shortest));
  await page.getByRole("button", { name: /Xem gợi ý/ }).click();
  await expect(page.locator("#goi-y")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("link", { name: "Chọn lại" }).click();
  await expect(minutes).toHaveValue("");
  await page.getByRole("button", { name: /Xem gợi ý/ }).click();
  await expect(page.locator("#goi-y")).toBeVisible();
  expect(await page.locator("#goi-y .ticket").count()).toBeLessThanOrEqual(3);
  for (const title of await page.locator("#goi-y .ticket h3").all()) await expect(title).toHaveText(/\S/);
});

test("DM dossiers expose a public profile and link to the right guide", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/doi-ngu-dm");
  const link = page.locator(".host h3 a").first();
  await expect(link.or(page.getByText(/Chưa có hồ sơ DM/))).toBeVisible();
  if (!(await link.count())) return;
  const href = await link.getAttribute("href");
  await link.click();
  await expect(page.locator("main h1")).toBeVisible();
  const booking = await page.locator(".note a.choose").first().getAttribute("href");
  expect(new URL(booking!, page.url()).searchParams.get("dm")).toEqual(href!.split("/").pop());
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
