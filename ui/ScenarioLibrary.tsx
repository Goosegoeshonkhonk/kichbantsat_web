"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { ScenarioCard } from "@/contracts/content";
import { filterScenarios, type ScenarioFilters } from "./filter-scenarios";
import { ScriptCard } from "./ScriptCard";
import styles from "./library.module.css";

const GENRE_ALL = "";

function parseFilters(search: string): ScenarioFilters {
  const query = new URLSearchParams(search);
  const duration = query.get("thoi-luong");
  const price = query.get("gia");
  const players = query.get("nguoi");
  return {
    query: query.get("q") ?? "",
    genre: query.get("chu-de") ?? "",
    duration: duration === "short" || duration === "medium" || duration === "long" ? duration : undefined,
    price: price === "200" || price === "240" || price === "280" ? price : undefined,
    players: players === "5" || players === "6" ? players : undefined,
  };
}

function subscribeToFilters(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener("kbs:filters-change", listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener("kbs:filters-change", listener);
  };
}

function getFilterSearch() { return window.location.search; }

function writeFilters(filters: ScenarioFilters) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.genre) params.set("chu-de", filters.genre);
  if (filters.duration) params.set("thoi-luong", filters.duration);
  if (filters.price) params.set("gia", filters.price);
  if (filters.players) params.set("nguoi", filters.players);
  const query = params.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  window.dispatchEvent(new Event("kbs:filters-change"));
}

export function ScenarioLibrary({ scenarios }: { scenarios: ScenarioCard[] }) {
  const search = useSyncExternalStore(subscribeToFilters, getFilterSearch, () => "");
  const filters = parseFilters(search);
  const [showMore, setShowMore] = useState(false);
  const results = useMemo(() => filterScenarios(scenarios, filters), [scenarios, filters]);
  const genres = useMemo(() => [...new Set(scenarios.flatMap((scenario) => scenario.genres))].sort((a, b) => a.localeCompare(b, "vi")), [scenarios]);

  function update(next: ScenarioFilters) {
    writeFilters(next);
  }

  const extraCount = Number(Boolean(filters.duration)) + Number(Boolean(filters.price)) + Number(Boolean(filters.players));

  return (
    <div className={styles.library}>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <span>Tìm trong hồ sơ</span>
          <input
            value={filters.query ?? ""}
            onChange={(event) => update({ ...filters, query: event.target.value })}
            placeholder="Tên kịch bản, chủ đề…"
            type="search"
          />
        </label>
        <label className={styles.genre}>
          <span>Chủ đề</span>
          <select value={filters.genre ?? GENRE_ALL} onChange={(event) => update({ ...filters, genre: event.target.value })}>
            <option value={GENRE_ALL}>Tất cả chủ đề</option>
            {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
          </select>
        </label>
        <button className={styles.moreButton} type="button" aria-expanded={showMore} onClick={() => setShowMore((value) => !value)}>
          Lọc thêm{extraCount > 0 ? ` · ${extraCount}` : ""}
          <span aria-hidden="true">{showMore ? "−" : "+"}</span>
        </button>
      </div>

      {showMore && (
        <div className={styles.moreFilters}>
          <label>
            <span>Thời lượng</span>
            <select value={filters.duration ?? ""} onChange={(event) => update({ ...filters, duration: (event.target.value || undefined) as ScenarioFilters["duration"] })}>
              <option value="">Mọi thời lượng</option><option value="short">Đến 3,5 giờ</option><option value="medium">3,5–4 giờ</option><option value="long">Từ 4 giờ</option>
            </select>
          </label>
          <label>
            <span>Giá từ / người</span>
            <select value={filters.price ?? ""} onChange={(event) => update({ ...filters, price: (event.target.value || undefined) as ScenarioFilters["price"] })}>
              <option value="">Mọi mức giá</option><option value="200">Đến 200k</option><option value="240">Đến 240k</option><option value="280">Đến 280k</option>
            </select>
          </label>
          <label>
            <span>Số người</span>
            <select value={filters.players ?? ""} onChange={(event) => update({ ...filters, players: (event.target.value || undefined) as ScenarioFilters["players"] })}>
              <option value="">Mọi nhóm</option><option value="5">5 người</option><option value="6">6 người</option>
            </select>
          </label>
        </div>
      )}

      <div className={styles.resultsLine} aria-live="polite">
        <span>{`${results.length} hồ sơ phù hợp`}</span>
        {extraCount > 0 || filters.query || filters.genre ? (
          <button className={styles.clear} type="button" onClick={() => update({ query: "", genre: "" })}>Xoá bộ lọc</button>
        ) : null}
      </div>

      {results.length ? (
        <div className={styles.grid}>{results.map((scenario) => <ScriptCard key={scenario.slug} scenario={scenario} />)}</div>
      ) : (
        <div className={styles.empty}><span className={styles.stamp}>HỒ SƠ TRỐNG</span><h2>Chưa tìm thấy câu chuyện phù hợp</h2><p>Thử đổi chủ đề hoặc nới các bộ lọc để mở thêm hồ sơ.</p></div>
      )}
    </div>
  );
}
