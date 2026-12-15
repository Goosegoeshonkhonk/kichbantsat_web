import { io } from "next/cache";
import { publicPage } from "@/lib/seo";
import { MatchBoard } from "../Boards";
import { communityIndex } from "@/modules/booking";
export async function generateMetadata() {
  await io();
  const metadata = publicPage(
    "/ghep-keo",
    "Ghép kèo Kịch Bản Sát",
    "Tìm nhóm đang thiếu người theo cơ sở, kịch bản và giờ chơi. Mở kèo hoặc nhập nhóm tại X.",
  );
  return (await communityIndex())["ghep-keo"] ? metadata : { ...metadata, robots: { index: false } };
}
export default async function Page({ searchParams }: PageProps<"/ghep-keo">) {
  await io();
  return (
    <main className="nightPage">
      <MatchBoard params={await searchParams} />
    </main>
  );
}
