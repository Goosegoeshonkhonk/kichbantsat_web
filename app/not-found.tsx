import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

// Every unknown address, including a scenario, location or news post that is no longer published
// (Global Constraint: Vietnamese only). It renders outside the guest layout, so it brings its own surface.
export default function NotFound() {
  return (
    <div className="surface-night" style={{ minHeight: "100dvh", display: "grid", alignItems: "center" }}>
      <main className="nightPage">
        <h1>Không tìm thấy trang</h1>
        <p>Trang bạn mở không có hoặc chưa được làm xong. Bạn quay về trang chủ để chọn kịch bản nhé.</p>
        <Link href="/" className="redLink">
          Về trang chủ
        </Link>
      </main>
    </div>
  );
}
