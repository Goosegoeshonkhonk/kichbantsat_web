import { Barlow_Condensed, Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";

// Self-hosted at build time by next/font: the browser never calls fonts.googleapis.com (spec F-6).
export const display = Barlow_Condensed({
  subsets: ["vietnamese", "latin"],
  weight: ["600"],
  display: "swap",
  variable: "--font-barlow-condensed",
});

export const body = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-be-vietnam-pro",
});

export const mono = JetBrains_Mono({
  subsets: ["vietnamese", "latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});
