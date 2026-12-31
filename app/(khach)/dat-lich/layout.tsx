
import type { ReactNode } from "react";
import styles from "@/ui/publication.module.css";

export default function BookingLayout({ children }: { children: ReactNode }) {
  return <main className={styles.page} data-booking-page="">

    <h1>Đặt lịch</h1>

    {children}
  </main>;
}
