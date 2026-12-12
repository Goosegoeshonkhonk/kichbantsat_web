import { expect, test } from "@playwright/test";

test("all routes include the baseline security headers", async ({ request }) => {
  const response = await request.get("/api/cron/tick");
  const headers = response.headers();

  expect(headers["strict-transport-security"]).toBe("max-age=63072000; includeSubDomains");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=()");
  expect(headers["x-frame-options"]).toBe("DENY");
});
