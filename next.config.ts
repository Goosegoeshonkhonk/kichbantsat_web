import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components ('use cache', cacheTag) is the caching model of spec 5.2.
  cacheComponents: true,
  // create-next-app default; OpenNext support is checked in plan Task 11 (turn off if unsupported).
  partialPrefetching: true,
};

export default nextConfig;
