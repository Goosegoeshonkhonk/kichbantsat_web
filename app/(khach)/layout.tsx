import { Suspense } from "react";
import { io } from "next/cache";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { getCachedHomeData } from "./home-data";

export default async function GuestLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="surface-night" style={{ minHeight: "100dvh" }}>
      <Header />
      {children}
      <Suspense fallback={<footer aria-hidden="true" />}><VenueFooter /></Suspense>
    </div>
  );
}

async function VenueFooter() {
  await io();
  const { venue } = await getCachedHomeData();
  return <Footer venue={venue} />;
}
