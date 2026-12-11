import type { Metadata } from "next";
import { io } from "next/cache";
import { getCachedPublicFaq } from "../content-data";
import styles from "@/ui/publication.module.css";

export const metadata: Metadata = { title: "Hỏi đáp", description: "Câu trả lời đã được xác nhận về trải nghiệm tại Kịch Bản Sát." };

export default async function FaqPage() {
  await io();
  const entries = await getCachedPublicFaq();
  return <main className={styles.page}>
    <p className={styles.eyebrow}>TRƯỚC KHI VÀO VAI</p><h1>Hỏi đáp</h1>
    <p className={styles.intro}>Những thông tin tiệm đã xác nhận sẽ được cập nhật tại đây.</p>
    {entries.length ? <div className={styles.faqList}>{entries.map((entry, index) => <section className={styles.faqItem} key={`${entry.question}-${index}`}><p className={styles.eyebrow}>{entry.category}</p><h2>{entry.question}</h2><p>{entry.answer}</p></section>)}</div> : <p className={styles.empty}>Mục hỏi đáp đang được cập nhật. Vui lòng liên hệ trực tiếp với tiệm nếu bạn cần xác nhận thông tin.</p>}
  </main>;
}
