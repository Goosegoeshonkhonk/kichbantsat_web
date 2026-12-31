import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import { calendarWeek } from "@/modules/booking";
import { Planner } from "./Planner";
import s from "@/ui/ops.module.css";
type Query = Promise<{ tuan?: string; coSo?: string; view?: string }>;
async function Schedule({ admin, query }: { admin: boolean; query: Query }) {
  const p = await requireRole(admin ? "admin.enter" : "portal.enter");
  const q = await query;
  const data = await calendarWeek(p.staffId, admin, q.coSo, q.tuan);
  return (
    <main className={s.main}>
      {data ? (
        <Planner key={data.location.id + data.days[0]} data={data} initialSheet={q.view === "sheet"} />
      ) : (
        <section className={s.notice}>
          <h1>{admin ? "Xếp ca" : "Đăng ký ca"}</h1>
          {admin
            ? "Chưa có cơ sở hoạt động."
            : "Tài khoản chưa được gán vai trò DM hoặc Trực page tại cơ sở đang mở. Hãy liên hệ quản lý."}
        </section>
      )}
    </main>
  );
}
export function CalendarPage({ admin, query }: { admin: boolean; query: Query }) {
  return (
    <Suspense fallback={<p className={s.main}>Đang tải lịch tuần…</p>}>
      <Schedule admin={admin} query={query} />
    </Suspense>
  );
}
