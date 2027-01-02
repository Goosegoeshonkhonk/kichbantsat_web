import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import postgres from "postgres";

const dbUrl = process.env.DATABASE_URL;
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;
const locationId = randomUUID();
const place = `Cơ sở thử ${locationId.slice(0, 8)}`;

test.describe("rooms on the opening schedule", () => {
  test.skip(!dbUrl || !email || !password, "DATABASE_URL and E2E admin credentials are required");

  const withSql = async (work: (sql: postgres.Sql) => Promise<unknown>) => {
    const sql = postgres(dbUrl!, { prepare: false, max: 1 });
    try { await work(sql); } finally { await sql.end(); }
  };
  test.beforeAll(() => withSql((sql) => sql`insert into locations (id, slug, city, name) values (${locationId}, ${locationId}, 'Test', ${place})`));
  test.afterAll(() => withSql(async (sql) => {
    await sql`delete from audit_log where table_name = 'rooms' and (after->>'locationId' = ${locationId} or before->>'locationId' = ${locationId} or row_id in (select id::text from rooms where location_id = ${locationId}))`;
    await sql`delete from rooms where location_id = ${locationId}`;
    await sql`delete from locations where id = ${locationId}`;
  }));

  test("an admin adds two rooms in a row, corrects one, and removes the other, on a phone", async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/nhan-vien/dang-nhap");
    await page.getByLabel("Username hoặc email").fill(email!);
    await page.getByLabel("Mật khẩu").fill(password!);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page).toHaveURL(/\/nhan-vien$/, { timeout: 15_000 });

    await page.goto(`/admin/lich-mo-ban?locationId=${locationId}`);
    const rooms = page.getByRole("region", { name: "Phòng" });
    await expect(rooms.getByText("chưa có phòng")).toBeVisible();
    await page.waitForLoadState("networkidle");

    const addForm = rooms.getByRole("form", { name: `Thêm phòng cho ${place}` });
    const add = async (name: string, capacity: string) => {
      await addForm.getByLabel("Tên phòng mới").fill(name);
      await addForm.getByLabel("Sức chứa").fill(capacity);
      await addForm.getByRole("button", { name: "Thêm phòng" }).click();
    };
    await add("Phòng A", "6");
    await expect(rooms.getByText("Phòng A · 6 người")).toBeVisible({ timeout: 15_000 });
    await add("Phòng B", "8");
    await expect(rooms.getByText("Phòng B · 8 người")).toBeVisible({ timeout: 15_000 });
    await add("phòng a", "5");
    await expect(addForm.getByText("Cơ sở này đã có phòng tên đó.")).toBeVisible({ timeout: 15_000 });
    await expect(addForm.getByLabel("Tên phòng mới")).toHaveValue("phòng a");

    await rooms.getByText("Phòng A · 6 người").click();
    const edit = rooms.getByRole("form", { name: "Sửa Phòng A" });
    await edit.getByLabel("Sức chứa").fill("7");
    await edit.getByRole("button", { name: "Lưu" }).click();
    await expect(rooms.getByText("Phòng A · 7 người")).toBeVisible({ timeout: 15_000 });

    await rooms.getByText("Phòng B · 8 người").click();
    await rooms.getByRole("form", { name: "Sửa Phòng B" }).getByRole("button", { name: "Xoá phòng" }).click();
    await expect(rooms.getByText("Phòng B · 8 người")).toHaveCount(0, { timeout: 15_000 });

    await page.getByText("+ Tạo mẫu mở bán").click();
    await expect(page.locator('select[name="roomId"] option', { hasText: place })).toHaveText([`Test · ${place} · Phòng A · sức chứa 7`]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
