import { About } from "../About";
import { getSelectedCity } from "@/lib/city";
import { publicPage } from "@/lib/seo";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { renderContentBlocks } from "@/ui/ContentBlocks";
import styles from "@/ui/publication.module.css";
import { getCachedPublicContentPage } from "../content-data";

const BUILTIN_SLUGS = ["ve-chung-toi", "coc-va-huy"] as const;
type Props = PageProps<"/[info]">;

export async function generateStaticParams() { return BUILTIN_SLUGS.map((info) => ({ info })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await io();
  const { info } = await params;
  const page = await getCachedPublicContentPage(info);
  if (!page && !BUILTIN_SLUGS.includes(info as (typeof BUILTIN_SLUGS)[number])) return { title: "Không tìm thấy trang" };
  return page ? publicPage(`/${info}`, page.metaTitle || page.title, page.metaDescription || page.description)
    : { title: info === "ve-chung-toi" ? "Về Kịch Bản Sát" : "Thông tin đặt chỗ", robots: { index: false } };
}

export default async function InfoPage({ params }: Props) {
  await io();
  const { info } = await params;
  const page = await getCachedPublicContentPage(info);
  if (!page && !BUILTIN_SLUGS.includes(info as (typeof BUILTIN_SLUGS)[number])) notFound();
  return <main className={styles.page}>
    <nav className={styles.breadcrumb} aria-label="Đường dẫn"><Link href="/">Trang chủ</Link><span aria-hidden="true">/</span><span>{page?.title ?? (info === "ve-chung-toi" ? "Về chúng tôi" : "Cọc và huỷ")}</span></nav>
    <p className={styles.eyebrow}>KỊCH BẢN SÁT</p>
    <h1>{page?.title ?? (info === "ve-chung-toi" ? "Về Kịch Bản Sát" : "Thông tin đặt chỗ")}</h1>
    {page?.description && <p className={styles.intro}>{page.description}</p>}
    {page?.body.length ? <article className={styles.story}>{renderContentBlocks(page.body)}</article> : info === "ve-chung-toi" ? null : <p className={styles.empty}>Nội dung trang đang được tiệm cập nhật. Thông tin sẽ chỉ xuất hiện sau khi được xác nhận.</p>}
    {info === "ve-chung-toi" && <About city={await getSelectedCity()} full />}
  </main>;
}
