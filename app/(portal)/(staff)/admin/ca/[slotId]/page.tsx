import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAdminSlotOperations } from "@/modules/booking";
import { requireRole } from "@/lib/auth/require-role";
import styles from "@/ui/ops.module.css";
import { SlotOperations } from "./SlotOperations";

export const metadata: Metadata = { title: "Điều kiện xuất ca", robots: { index: false } };
type Props = PageProps<"/admin/ca/[slotId]">;

async function SlotManager({ slotId }: { slotId: string }) {
  await requireRole("admin.enter");
  const data = await getAdminSlotOperations(slotId);
  if (!data) notFound();
  const startAt = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(data.slot.startAt);
  return <main className={styles.main}>
    <p className={styles.kicker}>VẬN HÀNH · {data.slot.city} · {data.slot.locationName}</p><h1>Điều kiện xuất ca</h1>
    <p className={styles.copy}>{startAt} · {data.slot.seatsHeld}/{data.slot.seatsMax} người</p><p><Link href="/admin/lich-mo-ban">← Lịch mở bán</Link></p>
    <SlotOperations slotId={slotId} data={data} />
  </main>;
}

export default async function SlotOperationsPage({ params }: Props) {
  const { slotId } = await params;
  return <Suspense fallback={null}><SlotManager slotId={slotId} /></Suspense>;
}
