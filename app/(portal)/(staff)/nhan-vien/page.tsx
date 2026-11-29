import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import styles from "@/ui/ops.module.css";

export const metadata: Metadata = { title: "Ca của tôi", robots: { index: false } };

// Every portal page checks access itself: a layout gate does not keep the page out of the response.
async function MyShifts() {
  await requireRole("portal.enter");
  return (
    <main className={styles.main}>
      <h1>Ca của tôi</h1>
      <p>Sẽ có ở đợt 1: các ca đã xuất cho bạn, khách, cọc và ghi chú.</p>
    </main>
  );
}

export default function MyShiftsPage() {
  return (
    <Suspense fallback={null}>
      <MyShifts />
    </Suspense>
  );
}
