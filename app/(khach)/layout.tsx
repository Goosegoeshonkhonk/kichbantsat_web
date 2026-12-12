import { Suspense } from "react";
import { io } from "next/cache";
import { DemoNotice } from "@/ui/DemoNotice";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { getCachedHomeData } from "./home-data";
import { getSelectedCity } from "@/lib/city";
import { isDemoEnvironment } from "@/lib/demo";

export default async function GuestLayout({ children }: LayoutProps<"/">) {
  const city = await getSelectedCity();
  return (
    <div className="surface-night" style={{ minHeight: "100dvh" }}>
      {isDemoEnvironment(process.env.APP_ENV) && <DemoNotice />}
      <Header city={city} />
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
