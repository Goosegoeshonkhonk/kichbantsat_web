import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import styles from "@/ui/ops.module.css";

export const metadata: Metadata = { title: "Cần xử lý", robots: { index: false } };

// Every portal page checks access itself: a layout gate does not keep the page out of the response.
async function NeedsAction() {
  await requireRole("admin.enter");
  return (
    <main className={styles.main}>
      <h1>Cần xử lý</h1>
      <p>Sẽ có ở đợt 1: chỗ mới giữ, cọc cần xác nhận, ca thiếu người dẫn hoặc phòng.</p>
    </main>
  );
}

export default function NeedsActionPage() {
  return (
    <Suspense fallback={null}>
      <NeedsAction />
    </Suspense>
  );
}
