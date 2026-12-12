import type { Metadata } from "next";
import { io } from "next/cache";
import { getCachedPublicScenarios } from "../content-data";
import { ScenarioLibrary } from "@/ui/ScenarioLibrary";
import styles from "@/ui/library.module.css";

export const metadata: Metadata = {
  title: "Thư viện hồ sơ",
  description: "Tìm câu chuyện nhập vai theo chủ đề, thời lượng, giá và số người chơi.",
};

export default async function ScenarioLibraryPage({ searchParams }: PageProps<"/kich-ban">) {
  await io();
  const [scenarios, params] = await Promise.all([getCachedPublicScenarios(), searchParams]);
  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <p className={styles.kicker}>PHÒNG LƯU TRỮ · XKS—01</p>
        <h1>Thư viện hồ sơ</h1>
        <p>Chọn một thế giới để bước vào. Mỗi hồ sơ ghi rõ số người, thời lượng và giá tham khảo.</p>
      </header>
      <ScenarioLibrary scenarios={scenarios} searchParams={params} />
    </main>
  );
}
