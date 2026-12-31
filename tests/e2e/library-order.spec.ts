import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

const dbUrl = process.env.DATABASE_URL;
const cronSecret = process.env.CRON_SECRET;
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;
const shelves = ["moi", "hot", "de"] as const;
let entryIds: string[] = [];
/** The scripts placed on Mới ra, Đang hot and Dễ nhập môn, then one that is on no shelf. */
let expected: string[] = [];

async function refreshCatalog() {
  const response = await fetch(`${process.env.E2E_BASE_URL ?? "http://localhost:3000"}/api/revalidate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cronSecret}` },
  });
  if (!response.ok) throw new Error(`Cache revalidation failed (${response.status})`);
}

/** Of the scripts this file placed, the order in which the page lists them. */
async function listed(page: Page) {
  const links = page.getByTestId("script-card").locator("a");
  await expect(links.first()).toBeVisible();
  const slugs = await links.evaluateAll((all) => all.map((link) => link.getAttribute("href")?.split("/").pop()));
  return slugs.filter((slug) => expected.includes(slug!));
}

test.describe("script library order", () => {
  test.skip(!dbUrl || !cronSecret, "DATABASE_URL and CRON_SECRET are required");

  test.beforeAll(async () => {
    const sql = postgres(dbUrl!, { prepare: false, max: 1 });
    try {
      // Last by name first, so the old alphabetical order cannot pass by accident.
      const free = await sql`
        select id, slug from scenarios s
        where status = 'published' and not exists (select 1 from shelf_entries e where e.scenario_id = s.id)
        order by name desc limit 4
      `;
      expect(free.length, "the dev database needs four published scripts outside every collection").toBe(4);
      for (const [index, shelf] of shelves.entries()) {
        const [entry] = await sql`
          insert into shelf_entries (scenario_id, shelf, reason, published, starts_at, editor)
          select ${free[index].id}, ${shelf}, 'E2E', true, now() - interval '1 minute', id from staff limit 1
          returning id
        `;
        entryIds.push(entry.id);
      }
      expected = free.map((scenario) => scenario.slug);
    } finally {
      await sql.end();
    }
    await refreshCatalog();
  });

  test.afterAll(async () => {
    if (!entryIds.length) return;
    const sql = postgres(dbUrl!, { prepare: false, max: 1 });
    try {
      await sql`delete from audit_log where table_name = 'shelf_entries' and row_id in ${sql(entryIds)}`;
      await sql`delete from shelf_entries where id in ${sql(entryIds)}`;
      entryIds = [];
    } finally {
      await sql.end();
    }
    await refreshCatalog();
  });

  for (const path of ["/kich-ban", "/"]) {
    test(`${path} lists Mới ra, Đang hot, Dễ nhập môn, then the rest`, async ({ page }) => {
      await page.goto(path);
      expect(await listed(page)).toEqual(expected);
    });
  }

  test("a script an admin approves for Đang hot moves ahead of Dễ nhập môn at once", async ({ page }) => {
    test.skip(!email || !password, "E2E admin credentials are required");
    test.setTimeout(60_000);
    const reason = `E2E duyệt ${randomUUID()}`;
    const slug = expected.at(-1)!;
    const sql = postgres(dbUrl!, { prepare: false, max: 1 });
    try {
      const [entry] = await sql`
        insert into shelf_entries (scenario_id, shelf, reason, published, starts_at, editor)
        select (select id from scenarios where slug = ${slug}), 'hot', ${reason}, false, now() - interval '1 minute', id
        from staff limit 1
        returning id
      `;
      entryIds.push(entry.id);
    } finally {
      await sql.end();
    }
    // Fills the catalogue cache while the script is still a draft. Its position is what to check: a
    // script's own badge hides the collection's name on the card.
    await page.goto("/kich-ban");
    expect(await listed(page)).toEqual(expected);

    await page.goto("/nhan-vien/dang-nhap");
    await page.getByLabel("Username hoặc email").fill(email!);
    await page.getByLabel("Mật khẩu").fill(password!);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page).toHaveURL(/\/nhan-vien$/, { timeout: 15_000 });
    await page.goto("/admin/cong-dong");
    await page.waitForLoadState("networkidle");
    await page.locator("form").filter({ hasText: reason }).getByRole("button", { name: "Duyệt đăng" }).click();
    await expect(page).toHaveURL(/saved=1$/, { timeout: 15_000 });

    await page.goto("/kich-ban");
    const [moi, hot, de] = expected;
    expect(await listed(page)).toEqual([moi, slug, hot, de]);
  });
});
