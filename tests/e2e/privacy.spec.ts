import { expect, test } from "@playwright/test";

test("privacy policy page exists and is linked from the footer", async ({ page }) => {
  const response = await page.goto("/chinh-sach-bao-mat");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText("Chính sách bảo mật");
  await expect(page).toHaveTitle("Chính sách bảo mật · X Kịch Bản Sát");
  // Spec 7.2: what is collected, why, where, how long, how to ask for deletion.
  for (const heading of ["Dữ liệu chúng tôi thu", "Dùng để làm gì", "Lưu ở đâu", "Lưu bao lâu", "Xem hoặc xoá dữ liệu"]) {
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }

  await page.goto("/");
  const link = page.getByRole("contentinfo").getByRole("link", { name: "Chính sách bảo mật" });
  await expect(link).toHaveAttribute("href", "/chinh-sach-bao-mat");
});
