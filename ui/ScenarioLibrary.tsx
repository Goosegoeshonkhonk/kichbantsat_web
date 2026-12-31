import type { ScenarioCard } from "@/contracts/content";
import Link from "next/link";
import { filterScenarios, type ScenarioFilters } from "./filter-scenarios";
import { ScriptCard } from "./ScriptCard";
import styles from "./library.module.css";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function parseFilters(params: SearchParams): ScenarioFilters {
  const duration = first(params["thoi-luong"]);
  const price = first(params.gia);
  const players = first(params.nguoi);
  return {
    query: first(params.q),
    genre: first(params["chu-de"]),
    duration: duration === "short" || duration === "medium" || duration === "long" ? duration : undefined,
    price: price === "200" || price === "240" || price === "280" ? price : undefined,
    players: /^(?:[1-9]|1[0-9]|20)$/.test(players) ? players : undefined,
  };
}

export function ScenarioLibrary({
  scenarios,
  searchParams,
  shelvesBySlug = {},
}: {
  scenarios: ScenarioCard[];
  searchParams: SearchParams;
  shelvesBySlug?: Record<string, { key: string; name: string }[]>;
}) {
  const filters = parseFilters(searchParams);
  const groups=Array.from({length:20},(_,i)=>i+1).filter(n=>scenarios.some(s=>n>=s.playersMin&&n<=s.playersMax));
  const results = filterScenarios(scenarios, filters);
  const genres = [...new Set(scenarios.flatMap((scenario) => scenario.genres))].sort((a, b) => a.localeCompare(b, "vi"));
  const extraCount = Number(Boolean(filters.duration)) + Number(Boolean(filters.price)) + Number(Boolean(filters.players));

  return (
    <div className={styles.library}>
      <form className={styles.filterForm} action="/kich-ban" method="get">
        {first(searchParams["co-so"]) && <input type="hidden" name="co-so" value={first(searchParams["co-so"])}/>}
        <div className={styles.toolbar}>
          <label className={styles.search}>
            <span>Tìm trong hồ sơ</span>
            <input defaultValue={filters.query} name="q" placeholder="Tên kịch bản, chủ đề…" type="search" />
          </label>
          <label className={styles.genre}>
            <span>Chủ đề</span>
            <select defaultValue={filters.genre ?? ""} name="chu-de">
              <option value="">Tất cả chủ đề</option>
              {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
            </select>
          </label>
          <details className={styles.moreFilters}>
            <summary className={styles.moreButton}>Lọc thêm{extraCount > 0 ? ` · ${extraCount}` : ""}<span aria-hidden="true">＋</span></summary>
            <div className={styles.moreFilterGrid}>
              <label>
                <span>Thời lượng</span>
                <select defaultValue={filters.duration ?? ""} name="thoi-luong">
                  <option value="">Mọi thời lượng</option><option value="short">Đến 3,5 giờ</option><option value="medium">3,5–4 giờ</option><option value="long">Từ 4 giờ</option>
                </select>
              </label>
              <label>
                <span>Giá từ / người</span>
                <select defaultValue={filters.price ?? ""} name="gia">
                  <option value="">Mọi mức giá</option><option value="200">Đến 200k</option><option value="240">Đến 240k</option><option value="280">Đến 280k</option>
                </select>
              </label>
              <label>
                <span>Số người</span>
                <select defaultValue={filters.players ?? ""} name="nguoi">
                  <option value="">Mọi nhóm</option>{groups.map(n=><option value={n} key={n}>{n} người</option>)}
                </select>
              </label>
            </div>
          </details>
          <button className={styles.applyFilters} type="submit">Lọc hồ sơ <span aria-hidden="true">→</span></button>
        </div>
      </form>

      <div className={styles.resultsLine}>
        <span>{`${results.length} hồ sơ phù hợp`}</span>
        {extraCount > 0 || filters.query || filters.genre ? <Link className={styles.clear} href="/kich-ban">Xoá bộ lọc</Link> : null}
      </div>

      {results.length ? (
        <div className={styles.grid}>{results.map((scenario) => <ScriptCard key={scenario.slug} scenario={scenario} shelves={shelvesBySlug[scenario.slug]} />)}</div>
      ) : (
        <div className={styles.empty}><span className={styles.stamp}>HỒ SƠ TRỐNG</span><h2>Chưa tìm thấy câu chuyện phù hợp</h2><p>Thử đổi chủ đề hoặc nới các bộ lọc để mở thêm hồ sơ.</p></div>
      )}
    </div>
  );
}
