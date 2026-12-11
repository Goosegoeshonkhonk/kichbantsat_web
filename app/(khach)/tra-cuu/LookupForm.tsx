"use client";

import Link from "next/link";
import { useActionState } from "react";
import { lookupBooking, type LookupState } from "./actions";
import styles from "@/ui/booking.module.css";

export function LookupForm() {
  const [state, action, pending] = useActionState<LookupState, FormData>(lookupBooking, {});
  if (state.result) return <section className={styles.success}><p className={styles.kicker}>ĐÃ XÁC MINH</p><h2>Yêu cầu đã tìm thấy</h2><p>Mở liên kết riêng để xem lại. Không chia sẻ liên kết này với người khác.</p><Link href={`/dat-cho/${state.result.code}?t=${encodeURIComponent(state.result.token)}`}>Xem yêu cầu →</Link></section>;
  return <form action={action} className={styles.form}>
    <label className={styles.trap} aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
    <label>Mã giữ chỗ<input name="code" placeholder="KBS-XXXXXXXX" autoCapitalize="characters" required /></label>
    <label>Số điện thoại đã dùng khi đặt<input name="phone" type="tel" autoComplete="tel" inputMode="tel" required /></label>
    <p className={styles.error} aria-live="polite">{state.error}</p>
    <button className={styles.submit} disabled={pending}>{pending ? "Đang tra cứu…" : "Tra cứu yêu cầu →"}</button>
  </form>;
}
