import Link from "next/link";
import type { Venue } from "@/contracts/content";
import styles from "./site.module.css";

export function Footer({ venue }: { venue: Venue }) {
  return (
    <footer className={styles.footer}>
      <div>
        <div className={styles.footerBrand}>X Kịch Bản Sát</div>
        {venue.hotline && <div>Hotline {venue.hotline}</div>}
        {venue.openingHours && <div>Mở cửa {venue.openingHours}</div>}
      </div>
      <nav className={styles.footerLinks} aria-label="Thông tin">
        <Link href="/hoi-dap">Hỏi đáp</Link>
        <Link href="/tra-cuu">Tra cứu giữ chỗ</Link>
        <Link href="/coc-va-huy">Cọc và huỷ</Link>
        <Link href="/chinh-sach-bao-mat">Chính sách bảo mật</Link>
      </nav>
    </footer>
  );
}
