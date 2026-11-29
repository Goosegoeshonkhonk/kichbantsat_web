import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { getCachedHomeData } from "./home-data";

export default async function GuestLayout({ children }: LayoutProps<"/">) {
  const { venue } = await getCachedHomeData();
  return (
    <div className="surface-night" style={{ minHeight: "100dvh" }}>
      <Header />
      {children}
      <Footer venue={venue} />
    </div>
  );
}
