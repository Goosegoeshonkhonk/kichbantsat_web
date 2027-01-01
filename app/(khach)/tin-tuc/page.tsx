import { publicPage } from "@/lib/seo";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { OptimizedImage } from "@/ui/OptimizedImage";
import { getCachedPublicNews } from "../content-data";
import styles from "@/ui/publication.module.css";

export async function generateMetadata(): Promise<Metadata> {
  await io();
  const title = "Chuyện ở tiệm";
  return (await getCachedPublicNews()).length
    ? publicPage("/tin-tuc", title, "Tin mới và những câu chuyện ở các cơ sở X Kịch Bản Sát tại Hà Nội, TP.HCM, Hải Phòng và Bắc Ninh.")
    : { title, robots: { index: false } };
}

const fallbackCover = "/illustrations/story-archive.webp";
const dateLabel = (date: Date | null) => date ? new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date) : "";

export default async function NewsPage() {
  await io();
  const posts = await getCachedPublicNews();
  return <main className={styles.page}>
    <p className={styles.eyebrow}>TỪ SỔ TAY CỦA TIỆM</p>
    <h1>Chuyện ở tiệm</h1>
    <p className={styles.intro}>Tin tức và những câu chuyện được Kịch Bản Sát chia sẻ.</p>
    {posts.length ? <div className={styles.newsGrid}>{posts.map((post) => <Link className={styles.newsCard} href={`/tin-tuc/${post.slug}`} key={post.slug}>
      <div className={styles.newsImage}><OptimizedImage src={post.coverUrl || fallbackCover} alt={post.coverAlt || `Minh họa cho ${post.title}`} fill sizes="(max-width: 700px) 100vw, 50vw" /></div>
      {post.publishedAt && <p className={styles.newsDate}>{dateLabel(post.publishedAt)}</p>}
      <h2>{post.title}</h2><p>{post.summary}</p>
    </Link>)}</div> : <p className={styles.empty}>Tiệm chưa có bản tin công khai. Những cập nhật mới sẽ được đăng tại đây.</p>}
  </main>;
}
