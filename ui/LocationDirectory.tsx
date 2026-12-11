"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import type { PublicLocation } from "@/contracts/content";
import { getSelectedCity, getServerCity, subscribeToCity } from "./city-store";
import styles from "./location-pages.module.css";

export function LocationDirectory({ locations }: { locations: PublicLocation[] }) {
  const city = useSyncExternalStore(subscribeToCity, getSelectedCity, getServerCity);

  const visible = useMemo(() => city ? locations.filter((location) => location.city === city) : locations, [city, locations]);
  if (!locations.length || !visible.length) {
    return (
      <section className={styles.empty}>
        <span className={styles.stamp}>{city ? "CHƯA MỞ CƠ SỞ" : "ĐANG XÁC MINH"}</span>
        <h2>{city ? `Thông tin cơ sở tại ${city} sẽ sớm được cập nhật` : "Thông tin cơ sở sẽ sớm được cập nhật"}</h2>
        <p>Địa chỉ và lịch chỉ xuất hiện sau khi được quán xác nhận.</p>
      </section>
    );
  }
  return (
    <div className={styles.locationGrid}>
      {visible.map((location) => (
        <article className={`${styles.locationCard} surface-paper`} key={location.slug}>
          <p className={styles.city}>{location.city}</p>
          <h2>{location.name}</h2>
          {location.address && <p>{location.address}</p>}
          <Link href={`/co-so/${location.slug}`}>Xem hồ sơ cơ sở <span aria-hidden="true">→</span></Link>
        </article>
      ))}
    </div>
  );
}
