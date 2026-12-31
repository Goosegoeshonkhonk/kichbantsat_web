import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { publicPage } from "@/lib/seo";
import { Guides } from "../Boards";
import GuestLoading from "../GuestLoading";
import { discover } from "../discovery";
import { communityIndex } from "@/modules/booking";
export async function generateMetadata() {
  await io();
  const metadata = publicPage(
    "/doi-ngu-dm",
    "Đội ngũ DM",
    "Khám phá phong cách, lời bình và kịch bản tủ của người dẫn tại từng cơ sở X Kịch Bản Sát.",
  );
  return (await communityIndex())["doi-ngu-dm"] ? metadata : { ...metadata, robots: { index: false } };
}
export default function Page(props: PageProps<"/doi-ngu-dm">) {
  return (
    <Suspense fallback={<GuestLoading />}>
      <GuideList {...props} />
    </Suspense>
  );
}

async function GuideList({ searchParams }: PageProps<"/doi-ngu-dm">) {
  await io();
  const branch = (await searchParams)["co-so"];
  const { branches, selected } = await discover(typeof branch === "string" ? branch : undefined);
  return (
    <main className="nightPage">
      <h1>Đội ngũ DM</h1>
      <nav className="indexTabs">
        <Link href="/doi-ngu-dm" aria-current={!selected}>
          Tất cả cơ sở
        </Link>
        {branches.map((b) => (
          <Link href={"?co-so=" + b.slug} key={b.slug} aria-current={b.slug === selected}>
            {b.name}
          </Link>
        ))}
      </nav>
      <Guides branch={selected} />
    </main>
  );
}
