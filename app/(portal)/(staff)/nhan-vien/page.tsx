import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import { listMyExportedSessions } from "@/modules/booking";
import styles from "@/ui/ops.module.css";

export const metadata: Metadata = { title: "Ca của tôi", robots: { index: false } };

async function MyShifts() {
  const principal = await requireRole("portal.enter");
  const rows = await listMyExportedSessions(principal.staffId);
  const dateTime = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh",
  });
  return (
    <main className={styles.main}>
      <p className={styles.kicker}>KỊCH BẢN SÁT · LỊCH ĐƯỢC PHÂN CÔNG</p>
      <h1>Ca của tôi</h1>
      {rows.length ? <section className={styles.scheduleList} aria-label="Ca đã xuất">
        {rows.map((row) => <article className={styles.scheduleItem} key={`${row.code}-${row.bookingId}`}>
          <div>
            <strong>{dateTime.format(row.startAt)} · {row.locationName}, {row.city}</strong>
            <p>{row.scenarioName} · Phòng {row.roomName ?? "chưa được ghi"} · Mã ca {row.code}</p>
            {row.groupChatUrl && <p><a href={row.groupChatUrl} target="_blank" rel="noreferrer">Mở nhóm chat của ca ↗</a></p>}
            <p>Khách: {row.customerName} · {row.playerCount} người · điện thoại kết thúc {row.phoneLast4}</p>
            {(row.npcRequested || row.costumeRequested) && <small>{[row.npcRequested && "Có yêu cầu NPC", row.costumeRequested && "Có yêu cầu trang phục cổ trang"].filter(Boolean).join(" · ")}</small>}
          </div>
        </article>)}
      </section> : <p className={styles.copy}>Chưa có ca nào được xuất cho bạn.</p>}
    </main>
  );
}

export default function MyShiftsPage() {
  return <Suspense fallback={<main className={styles.main}>Đang tải ca được phân công…</main>}><MyShifts /></Suspense>;
}
