import { FacebookArchive } from "@/ui/FacebookArchive";
import { discover } from "../discovery";
import { CollectionGrid } from "./CollectionGrid";
import Link from "next/link";
import { publicPage } from "@/lib/seo";
import type { Metadata } from "next";
import { io } from "next/cache";
import { getCachedPublicScenarios } from "../content-data";
import { ScenarioLibrary } from "@/ui/ScenarioLibrary";
import { orderByShelf } from "@/ui/filter-scenarios";
import styles from "@/ui/library.module.css";

export async function generateMetadata(): Promise<Metadata> {
  await io();
  const title = "Kho kịch bản sát";
  return (await getCachedPublicScenarios()).length
    ? publicPage("/kich-ban", title, "Tất cả kịch bản sát tại X Kịch Bản Sát. Lọc theo thể loại, số người, thời lượng và giá để tìm bộ hợp nhóm bạn.")
    : { title, robots: { index: false } };
}

export default async function ScenarioLibraryPage({ searchParams }: PageProps<"/kich-ban">) {
  await io();
  const params = await searchParams;
  const {
    collections,
    cards: scenarios,
    branches,
    selected,
    shelvesBySlug,
  } = await discover(typeof params["co-so"] === "string" ? params["co-so"] : undefined);
  const shelf = collections.find((c) => c.key === params.bo);
  if (shelf) return <CollectionGrid shelf={shelf} collections={collections} scenarios={scenarios} branch={selected} />;
  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <p className={styles.kicker}>PHÒNG LƯU TRỮ · XKS—01</p>
        <h1>Kho kịch bản</h1>

      </header>
      <nav className="indexTabs" id="tim-kiem">
        <Link href="/kich-ban" aria-current={!selected}>
          Tất cả cơ sở
        </Link>
        {branches.map((b) => (
          <Link key={b.slug} href={"?co-so=" + b.slug} aria-current={selected === b.slug}>
            {b.name}
          </Link>
        ))}
      </nav>
      <ScenarioLibrary scenarios={orderByShelf(scenarios, collections)} searchParams={params} shelvesBySlug={shelvesBySlug} />
      {!selected && <FacebookArchive exclude={scenarios.map(c=>c.name)}/>}
    </main>
  );
}
