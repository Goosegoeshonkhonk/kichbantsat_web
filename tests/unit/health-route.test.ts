import { describe, expect, it, vi } from "vitest";

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));
vi.mock("@/modules/system", () => ({
  getHeartbeat: async () => {
    throw new Error("database unreachable");
  },
}));

const { GET } = await import("@/app/api/health/route");

describe("GET /api/health when the database is down", () => {
  it("answers 503 with db: error and no caching", async () => {
    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.json()).toMatchObject({ ok: false, db: "error" });
  });
});
