import { afterEach, describe, expect, it } from "vitest";
import { authorizeCronRequest } from "@/lib/auth/cron-secret";

const originalSecret = process.env.CRON_SECRET;

afterEach(() => {
  if (originalSecret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = originalSecret;
});

describe("cron request authorization", () => {
  it("fails closed when no secret is configured", () => {
    delete process.env.CRON_SECRET;
    expect(authorizeCronRequest(new Request("http://localhost/api/cron/tick"))).toBe("unconfigured");
  });

  it("accepts only the exact Bearer token", () => {
    process.env.CRON_SECRET = "local-test-secret";
    expect(authorizeCronRequest(new Request("http://localhost/api/cron/tick", {
      headers: { authorization: "Bearer local-test-secret" },
    }))).toBe("authorized");
    expect(authorizeCronRequest(new Request("http://localhost/api/cron/tick", {
      headers: { authorization: "Bearer wrong" },
    }))).toBe("unauthorized");
  });
});
