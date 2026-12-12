import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OptimizedImage } from "@/ui/OptimizedImage";
import { renderContentBlocks } from "@/ui/ContentBlocks";
import styles from "@/ui/publication.module.css";
import { getCachedPublicNewsPost } from "../../content-data";

type Props = PageProps<"/tin-tuc/[slug]">;
const fallbackCover = "/illustrations/story-archive.webp";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const post = await getCachedPublicNewsPost(slug);
  return post ? { title: post.metaTitle || post.title, description: post.metaDescription || post.summary, openGraph: { title: post.metaTitle || post.title, description: post.metaDescription || post.summary, images: [{ url: post.coverUrl || fallbackCover, alt: post.coverAlt || post.title }] } } : { title: "Không tìm thấy bản tin" };
}

export default async function NewsDetailPage({ params }: Props) {
  await io();
  const { slug } = await params;
  const post = await getCachedPublicNewsPost(slug);
  if (!post) notFound();
  return <main className={styles.page}>
    <nav className={styles.breadcrumb} aria-label="Đường dẫn"><Link href="/tin-tuc">Chuyện ở tiệm</Link><span aria-hidden="true">/</span><span>{post.title}</span></nav>
    <article>
      <p className={styles.eyebrow}>BẢN TIN KỊCH BẢN SÁT</p><h1>{post.title}</h1>
      <p className={styles.intro}>{post.summary}</p>
      <div className={styles.newsImage}><OptimizedImage src={post.coverUrl || fallbackCover} alt={post.coverAlt || `Minh họa cho ${post.title}`} fill sizes="(max-width: 700px) 100vw, 75vw" preload /></div>
      <div className={styles.story}>{renderContentBlocks(post.body)}</div>
    </article>
  </main>;
}
