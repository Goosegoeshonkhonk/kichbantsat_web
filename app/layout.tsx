import type { Metadata } from "next";
import { body, display, mono } from "./fonts";
import "./globals.css";
import { RouteErrorBoundary } from "@/ui/RouteErrorBoundary";

export const metadata: Metadata = {
  title: {
    default: "X Kịch Bản Sát",
    template: "%s · X Kịch Bản Sát",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${display.variable} ${body.variable} ${mono.variable} antialiased`}>
      <body><RouteErrorBoundary>{children}</RouteErrorBoundary></body>
    </html>
  );
}
