import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Turbopack scoped to this checkout instead of the unrelated pnpm workspace above it.
  turbopack: { root: process.cwd() },
  // Let OpenNext select postgres's workerd conditional export for Cloudflare Workers.
  serverExternalPackages: ["postgres"],
  // Always put the title and share image in <head>. By default only known crawlers get that, but guests
  // and crawlers share one stored copy of a page (lib/page-cache.ts).
  htmlLimitedBots: /.*/,
  async headers() {
    return [
      ...["/admin/:path*", "/nhan-vien/:path*", "/dat-cho/:path*", "/tra-cuu/:path*"].map(source => ({source,headers:[{key:"Cache-Control",value:"private, no-store"}]})),
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
