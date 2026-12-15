import type { Metadata } from "next";
import { PortalStatus } from "./PortalStatus";
export const metadata: Metadata = {
  manifest: "/ca-cua-toi.webmanifest",
  icons: { apple: "/staff-192.png" },
  appleWebApp: {capable:true,title:"Ca của tôi",statusBarStyle:"default"},
  robots: { index:false, follow:false }
};
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <div className="surface-ops"><PortalStatus />{children}</div>;
}
