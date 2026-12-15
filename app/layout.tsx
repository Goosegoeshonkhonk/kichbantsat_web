import type { Metadata } from "next";
import { siteOrigin } from "@/lib/seo";
import "./globals.css";
import { RouteErrorBoundary } from "@/ui/RouteErrorBoundary";

const origin = siteOrigin();
export const metadata: Metadata = {
  ...(origin ? { metadataBase: new URL(origin) } : { robots: { index: false } }),
  title: {
    default: "X Kịch Bản Sát",
    template: "%s · X Kịch Bản Sát",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="antialiased">
      <body><RouteErrorBoundary>{children}</RouteErrorBoundary></body>
    </html>
  );
}
