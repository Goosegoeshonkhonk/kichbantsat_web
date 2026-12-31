import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import postgres from "postgres";

const dbUrl = process.env.DATABASE_URL;
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;
const cronSecret = process.env.CRON_SECRET;
const slug = `cache-e2e-${randomUUID()}`;
const initialName = `Bản kiểm tra cache ${slug}`;
const updatedName = `Đã đăng ${slug}`;
let scenarioId: string | undefined;

test.describe("admin content publishing invalidates guest pages", () => {
  test.skip(!dbUrl || !email || !password || !cronSecret, "DATABASE_URL, E2E admin credentials, and CRON_SECRET are required");

  test.beforeAll(async () => {
    const sql = postgres(dbUrl!, { prepare: false, max: 1 });
    try {
      const [scenario] = await sql`
        insert into scenarios (slug, name, difficulty, horror, players_min, players_max, duration_min, duration_max, price_day, price_night, status)
        values (${slug}, ${initialName}, 1, 0, 4, 6, 120, 180, 100000, 100000, 'published')
        returning id
      `;
      scenarioId = scenario.id;
    } finally {
      await sql.end();
    }
  });

  test.afterAll(async () => {
    if (!scenarioId) return;
    const sql = postgres(dbUrl!, { prepare: false, max: 1 });
    try {
      await sql`delete from audit_log where table_name = 'scenario' and row_id = ${scenarioId}`;
      await sql`delete from content_drafts where entity_type = 'scenario' and entity_id = ${scenarioId}`;
      await sql`delete from content_revisions where entity_type = 'scenario' and entity_id = ${scenarioId}`;
      await sql`delete from scenarios where id = ${scenarioId}`;
    } finally {
      await sql.end();
    }

    const baseUrl = process.env.E2E_BASE_URL ?? "http://localhost:3000";
    const response = await fetch(`${baseUrl}/api/revalidate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cronSecret}` },
    });
    if (!response.ok) throw new Error(`Cache revalidation after E2E fixture cleanup failed (${response.status})`);
  });

  test("publishing a draft updates the home page and scenario page immediately", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/nhan-vien/dang-nhap");
    await page.getByLabel("Username hoặc email").fill(email!);
    await page.getByLabel("Mật khẩu").fill(password!);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    // The suite's first sign-in: from a CI runner to the dev database it can take longer than the default 5 s.
    await expect(page).toHaveURL(/\/nhan-vien$/, { timeout: 15_000 });

    await page.goto(`/admin/noi-dung/scenario/${scenarioId}`);
    // The editor title comes first; the admin-only preview below repeats the name in its own h1.
    await expect(page.getByRole("heading", { level: 1, name: initialName }).first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    // The effect picker has its own status line, so each notice is found by its text.
    await page.getByLabel("Tên hồ sơ").fill(updatedName);
    await page.getByRole("button", { name: "Lưu bản nháp" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Đã lưu nháp" })).toBeVisible({ timeout: 15_000 });
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Đăng thay đổi" }).click();
    await expect(page).toHaveURL(/result=published$/, { timeout: 15_000 });
    await expect(page.getByRole("status").filter({ hasText: "Đã đăng bản nháp" })).toBeVisible({ timeout: 15_000 });

    await page.goto("/");
    await expect(page.getByRole("heading", { name: updatedName })).toBeVisible();
    await page.goto(`/kich-ban/${slug}`);
    await expect(page.getByRole("heading", { name: updatedName })).toBeVisible();

    await page.goto(`/admin/noi-dung/scenario/${scenarioId}?result=published`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Hoàn tác lần đăng gần nhất" }).click();
    await expect(page).toHaveURL(/result=undone$/, { timeout: 15_000 });
    await expect(page.getByRole("status").filter({ hasText: "Đã hoàn tác" })).toBeVisible({ timeout: 15_000 });

    await page.goto("/");
    await expect(page.getByRole("heading", { name: initialName })).toBeVisible();
    await page.goto(`/kich-ban/${slug}`);
    await expect(page.getByRole("heading", { name: initialName })).toBeVisible();
  });
});
