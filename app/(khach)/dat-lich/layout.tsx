import { isBookingPreview } from "@/lib/preview";
import type { ReactNode } from "react";
import styles from "@/ui/publication.module.css";

export default function BookingLayout({ children }: { children: ReactNode }) {
  return <main className={styles.page}>
    <p className={styles.eyebrow}>CHỌN CUỘC CHƠI</p>
    <h1>Đặt lịch vào vai</h1>
    <p className={styles.intro}>Chọn thành phố, cơ sở, hồ sơ và ca đang mở. {isBookingPreview() ? "Lịch thử chỉ dùng trên bản demo, không gửi tin nhắn." : "Tiệm sẽ liên hệ để xác nhận yêu cầu trước khi lịch được chốt."}</p>
    {children}
  </main>;
}
