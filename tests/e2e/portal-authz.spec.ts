import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";
import postgres from "postgres";

// A signed-in guide (GM) passes proxy.ts, so the admin page itself must refuse to render for them:
// a layout gate alone does not keep the page out of the response (Next 16 auth guide).
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const dbUrl = process.env.DATABASE_URL;
const email = `gm-${randomUUID().slice(0, 8)}@example.test`;
const password = randomBytes(12).toString("base64url");
let authId: string | undefined;
const ADMIN_CONTENT = "chỗ mới giữ, cọc cần xác nhận";

test.describe("portal authorization per page", () => {
  test.skip(!url || !serviceKey || !dbUrl, "Supabase and database settings are not set");

  test.beforeAll(async () => {
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } });
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    authId = data.user.id;
    const sql = postgres(dbUrl!, { prepare: false, max: 1 });
    try {
      const [row] = await sql`insert into staff (auth_user_id, name, email) values (${authId}, ${"GM thử"}, ${email}) returning id`;
      await sql`insert into staff_roles (staff_id, role) values (${row.id}, ${"gm"})`;
    } finally {
      await sql.end();
    }
  });

  test.afterAll(async () => {
    const sql = postgres(dbUrl!, { prepare: false, max: 1 });
    try {
      await sql`delete from audit_log where actor_staff_id in (select id from staff where email = ${email})`;
      await sql`delete from staff where email = ${email}`;
    } finally {
      await sql.end();
    }
    if (authId) await createClient(url!, serviceKey!, { auth: { persistSession: false } }).auth.admin.deleteUser(authId);
  });

  test("a GM is sent away from /admin and never receives its content", async ({ page }) => {
    await page.goto("/nhan-vien/dang-nhap");
    await page.getByLabel("Username hoặc email").fill(email);
    await page.getByLabel("Mật khẩu").fill(password);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page).toHaveURL(/\/nhan-vien$/);
    // A guide's portal bar offers their own shifts and shift sign-up, nothing from the admin side.
    await expect(page.getByRole("navigation", { name: "Điều hướng nội bộ" }).getByRole("link")).toHaveText(["Ca của tôi", "Đăng ký ca"]);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/nhan-vien\?loi=khong-co-quyen$/);

    // The raw responses, HTML and RSC payload alike, must not carry the admin page's content
    // (its tab title "Cần xử lý" is not data and may appear).
    const variants: Record<string, string>[] = [{}, { RSC: "1" }];
    for (const headers of variants) {
      const res = await page.request.get("/admin", { headers, maxRedirects: 0 });
      expect(await res.text()).not.toContain(ADMIN_CONTENT);
    }
  });
});
