import { expect, test } from "@playwright/test";

test("GET /api/health reports the database and is never cached", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");
  const body = await response.json();
  expect(body).toMatchObject({ ok: true, db: "ok" });
  expect(typeof body.version).toBe("string");
  expect(body.cronAt === null || !Number.isNaN(Date.parse(body.cronAt))).toBe(true);
});
