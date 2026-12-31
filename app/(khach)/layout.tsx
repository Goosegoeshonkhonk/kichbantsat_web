import { defaults, guestFontCSS } from "@/contracts/fonts";
import { isBookingPreview } from "@/lib/preview";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { getCachedHomeData } from "./home-data";
import { getSelectedCity } from "@/lib/city";

export default async function GuestLayout({ children }: LayoutProps<"/">) {
  const [city, home] = await Promise.all([getSelectedCity(), getCachedHomeData()]);
  const css = guestFontCSS(home.fonts ?? defaults);
  return (
    <div className="surface-night" style={{ minHeight: "100dvh" }}>
      {css && <style>{css}</style>}
      <script src="/roleplay.js?v=bookmarks" defer/>
      {/* Loaded on every guest page: React does not run a script tag rendered after a client-side
          navigation, so the booking form reached from a link (Vào kèo, Chọn DM) would stay empty.
          The script watches the page and enhances the form whenever it appears. */}
      <script src="/booking-thumbs.js" defer/>

      {isBookingPreview() && <div style={{textAlign:"center",fontSize:13,padding:"7px 12px",background:"#402124",color:"#fff"}}>Bản thử · Dữ liệu từ tiệm · Chỉ đặt thử trên ca demo</div>}
      <Header city={city} />
      <div className="guestContent">{children}</div>
      <Footer venue={home.venue} />
    </div>
  );
}
