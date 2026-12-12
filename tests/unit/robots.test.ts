import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("robots.txt", () => {
  it("keeps every page of a demo or preview deployment out of search engines", () => {
    vi.stubEnv("APP_ENV", "preview");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://kichbansat-preview.example.workers.dev");

    const result = robots();

    expect(result.rules).toEqual([{ userAgent: "*", disallow: "/" }]);
    expect(result.sitemap).toBeUndefined();
  });

  it("lets search engines read the guest site in production, but not the portal or the API", () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://kichbansat.vn");

    const result = robots();

    expect(result.rules).toEqual([{ userAgent: "*", allow: "/", disallow: ["/admin", "/nhan-vien", "/api/"] }]);
    expect(result.sitemap).toBe("https://kichbansat.vn/sitemap.xml");
  });
});
