import type { Metadata } from "next";
import { io } from "next/cache";
import { getCachedPublicLocations } from "../content-data";
import { LocationDirectory } from "@/ui/LocationDirectory";
import styles from "@/ui/location-pages.module.css";

export const metadata: Metadata = {
  title: "Các cơ sở",
  description: "Thông tin các cơ sở X Kịch Bản Sát đã xác minh.",
};

export default async function LocationsPage() {
  await io();
  const locations = await getCachedPublicLocations();
  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <p className={styles.kicker}>ĐIỂM ĐẾN · XKS—02</p>
        <h1>Các cơ sở</h1>
        <p>Chọn cơ sở để xem địa chỉ, kịch bản có thể chơi và các trải nghiệm đi kèm.</p>
      </header>
      <LocationDirectory locations={locations} />
    </main>
  );
}
