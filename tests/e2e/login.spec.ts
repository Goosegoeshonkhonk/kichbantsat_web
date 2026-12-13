import { expect, test } from "@playwright/test";

// A dev-only admin created with `pnpm bootstrap-admin`; credentials live in .env.local / CI secrets.
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

// Next 16 keeps the page you navigated away from mounted but hidden (React Activity), so query the
// visible heading by role rather than every <h1> in the DOM.
const visibleH1 = (page: import("@playwright/test").Page) => page.getByRole("heading", { level: 1 });

test.describe("staff portal login", () => {
  test.skip(!email || !password, "E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD are not set");

  test("a signed-out visitor to /admin lands on the login page", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/nhan-vien\/dang-nhap\?next=%2Fadmin$/);
    await expect(visibleH1(page)).toHaveText("Đăng nhập");
  });

  test("a wrong password says so and stays on the login page", async ({ page }) => {
    await page.goto("/nhan-vien/dang-nhap");
    await page.getByLabel("Username hoặc email").fill(email!);
    await page.getByLabel("Mật khẩu").fill("not-the-password");
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page.getByText("Username/email hoặc mật khẩu chưa đúng.")).toBeVisible();
    await expect(page).toHaveURL(/\/nhan-vien\/dang-nhap/);
  });

  test("an admin signs in with spaces and capitals in the email, reaches /admin, then signs out", async ({ page }) => {
    await page.goto("/admin");
    await page.getByLabel("Email").fill(`  ${email!.toUpperCase()} `);
    await page.getByLabel("Mật khẩu").fill(password!);
    await page.getByRole("button", { name: "Đăng nhập" }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(visibleH1(page)).toHaveText("Cần xử lý");
    await expect(page.getByTestId("session-badge")).toContainText("Admin");

    // The portal bar marks the section the admin is in, and follows them to the next one.
    const nav = page.getByRole("navigation", { name: "Điều hướng nội bộ" });
    await expect(nav.getByRole("link", { name: /^Cần xử lý/ })).toHaveAttribute("aria-current", "page");
    await nav.getByRole("link", { name: "Nội dung web" }).click();
    await expect(page).toHaveURL(/\/admin\/noi-dung$/);
    await expect(visibleH1(page)).toHaveText("Nội dung website");
    await expect(nav.getByRole("link", { name: "Nội dung web" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: /^Cần xử lý/ })).not.toHaveAttribute("aria-current", "page");

    // On a phone each "Tạo … +" button keeps its label on one line instead of squeezing into a narrow column.
    await page.setViewportSize({ width: 390, height: 900 });
    const createButtons = page.getByRole("region", { name: "Tạo nội dung" }).getByRole("button");
    await expect(createButtons).toHaveCount(5);
    for (const button of await createButtons.all()) expect((await button.boundingBox())?.height).toBeLessThanOrEqual(48);
    await page.setViewportSize({ width: 1280, height: 720 });

    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/nhan-vien\/dang-nhap/);
  });
});
