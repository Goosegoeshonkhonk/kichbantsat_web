import { publicPage } from "@/lib/seo";
import type { Metadata } from "next";
import { io } from "next/cache";
import { getCachedPublicLocations } from "../content-data";
import { LocationDirectory } from "@/ui/LocationDirectory";
import { getSelectedCity } from "@/lib/city";
import styles from "@/ui/location-pages.module.css";

export async function generateMetadata(): Promise<Metadata> {
  await io();
  const title = "Các cơ sở kịch bản sát";
  return (await getCachedPublicLocations()).length
    ? publicPage("/co-so", title, "Địa chỉ, giờ mở cửa và số điện thoại các cơ sở X Kịch Bản Sát tại Hà Nội, TP.HCM, Hải Phòng và Bắc Ninh.")
    : { title, robots: { index: false } };
}

export default async function LocationsPage() {
  await io();
  const [locations, city] = await Promise.all([getCachedPublicLocations(), getSelectedCity()]);
  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <p className={styles.kicker}>ĐIỂM ĐẾN · XKS—02</p>
        <h1>Các cơ sở</h1>
        <p>Chọn cơ sở để xem địa chỉ, kịch bản có thể chơi và các trải nghiệm đi kèm.</p>
      </header>
      <LocationDirectory locations={locations} city={city} />
    </main>
  );
}
