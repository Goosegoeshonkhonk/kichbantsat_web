"use client";

import Link from "next/link";
import Script from "next/script";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { formatGathering, formatPlayers } from "@/ui/format";
import { submitBooking, type BookingActionState } from "./actions";
import styles from "@/ui/booking.module.css";

type TurnstileOptions = {
  sitekey: string;
  action: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render(container: HTMLElement, options: TurnstileOptions): string;
      reset(widgetId: string): void;
      remove(widgetId: string): void;
    };
  }
}

type LocationOption = { id: string; slug: string; city: string; name: string; npcAvailable: boolean; costumeAvailable: boolean };
type ScenarioOption = { id: string; slug: string; name: string; playersMin: number; playersMax: number; durationMin: number; durationMax: number };
type SlotOption = { id: string; locationId: string; scenarioId: string | null; startAt: string; endAt: string; seatsMax: number; seatsHeld: number };

export function BookingForm({ locations, scenarios, scenarioLocationLinks, slots, defaultCity, defaultLocation, defaultScenario, defaultSlot }: {
  locations: LocationOption[]; scenarios: ScenarioOption[]; scenarioLocationLinks: { scenarioId: string; locationId: string }[]; slots: SlotOption[]; defaultCity?: string; defaultLocation?: string; defaultScenario?: string; defaultSlot?: string;
}) {
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const wasPending = useRef(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileError, setTurnstileError] = useState(false);
  const initialLocation = locations.find((location) => location.slug === defaultLocation);
  const initialScenario = scenarios.find((scenario) => scenario.slug === defaultScenario);
  const [city, setCity] = useState(initialLocation?.city ?? defaultCity ?? "");
  const [locationId, setLocationId] = useState(initialLocation?.id ?? "");
  const [scenarioId, setScenarioId] = useState(initialScenario?.id ?? "");
  const [slotId, setSlotId] = useState(defaultSlot ?? "");
  const [playerCount, setPlayerCount] = useState("");
  const [state, formAction, pending] = useActionState<BookingActionState, FormData>(submitBooking, {});

  function renderTurnstile() {
    if (!turnstileSiteKey || !window.turnstile || !turnstileRef.current || widgetId.current) return;
    widgetId.current = window.turnstile.render(turnstileRef.current, {
      sitekey: turnstileSiteKey,
      action: "booking",
      callback: (token) => { setTurnstileToken(token); setTurnstileError(false); },
      "expired-callback": () => setTurnstileToken(""),
      "error-callback": () => { setTurnstileToken(""); setTurnstileError(true); },
    });
  }

  useEffect(() => {
    if (wasPending.current && !pending && widgetId.current && window.turnstile) {
      // A successful submit replaces the form, so its widget is gone: remove it instead of resetting it.
      if (state.success) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      } else {
        window.turnstile.reset(widgetId.current);
      }
      setTurnstileToken("");
    }
    wasPending.current = pending;
  }, [pending, state.success]);

  useEffect(() => () => {
    if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
  }, []);

  const cityNames = useMemo(() => [...new Set(locations.map((location) => location.city))], [locations]);
  const visibleLocations = locations.filter((location) => !city || location.city === city);
  const visibleScenarios = scenarios.filter((scenario) => scenarioLocationLinks.some((link) => link.locationId === locationId && link.scenarioId === scenario.id));
  const selectedLocation = locations.find((location) => location.id === locationId);
  const selectedScenario = scenarios.find((scenario) => scenario.id === scenarioId);
  const filteredSlots = slots.filter((slot) => slot.locationId === locationId && (!slot.scenarioId || slot.scenarioId === scenarioId) && (!selectedScenario || slot.seatsMax - slot.seatsHeld >= Number(playerCount || 1)));

  if (state.success) {
    return <section className={styles.success} aria-live="polite">
      <p className={styles.kicker}>ĐÃ GHI NHẬN YÊU CẦU</p>
      <h2>Mã giữ chỗ {state.success.code}</h2>
      <p>Tiệm sẽ liên hệ để xác nhận lịch và chi phí các lựa chọn thêm. Lưu đường dẫn này để xem lại yêu cầu; số điện thoại không xuất hiện trong liên kết.</p>
      <Link href={`/dat-cho/${state.success.code}?t=${encodeURIComponent(state.success.token)}`}>Xem lại yêu cầu →</Link>
    </section>;
  }

  if (locations.length === 0) {
    return <section className={styles.empty} aria-labelledby="booking-empty-title">
      <p className={styles.kicker}>LỊCH CHƠI ĐANG ĐƯỢC CẬP NHẬT</p>
      <h2 id="booking-empty-title">Chưa có cơ sở mở đặt lịch trực tuyến</h2>
      <p>Nhắn tiệm để được tư vấn kịch bản và lịch chơi phù hợp.</p>
      <a href="https://www.facebook.com/kichbansat" target="_blank" rel="noopener noreferrer">Nhắn tiệm qua Facebook <span aria-hidden="true">↗</span></a>
    </section>;
  }

  return <form action={formAction} className={styles.form}>
    {turnstileSiteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={renderTurnstile} />}
    <label className={styles.trap} aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
    <section className={styles.step}>
      <span className={styles.number}>01</span><div className={styles.stepBody}><h2>Chọn nơi chơi</h2>
        <label>Thành phố<select value={city} onChange={(event) => { setCity(event.target.value); setLocationId(""); setScenarioId(""); setSlotId(""); }} required><option value="">Chọn thành phố</option>{cityNames.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label>Cơ sở<select name="locationId" value={locationId} onChange={(event) => { setLocationId(event.target.value); setScenarioId(""); setSlotId(""); }} required><option value="">Chọn cơ sở</option>{visibleLocations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}</select></label>
      </div>
    </section>
    <section className={styles.step}>
      <span className={styles.number}>02</span><div className={styles.stepBody}><h2>Chọn hồ sơ và số người</h2>
        <label>Hồ sơ<select name="scenarioId" value={scenarioId} onChange={(event) => { setScenarioId(event.target.value); setSlotId(""); }} required><option value="">Chọn hồ sơ</option>{visibleScenarios.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name} · {formatPlayers(scenario.playersMin, scenario.playersMax)}</option>)}</select></label>
        <label>Số người<select name="playerCount" value={playerCount} onChange={(event) => { setPlayerCount(event.target.value); setSlotId(""); }} required><option value="">Chọn số người</option>{selectedScenario && Array.from({ length: selectedScenario.playersMax }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} người</option>)}</select></label>
        <p className={styles.note} aria-live="polite">{selectedScenario && playerCount && Number(playerCount) < selectedScenario.playersMin && <><b>Ghép lẻ.</b> Quán ghép bạn với khách khác tới đủ {selectedScenario.playersMin} người và báo trong nhóm chat của ca. Chưa đủ trước 24 giờ thì quán dời ca hoặc hoàn cọc.</>}</p>
      </div>
    </section>
    <section className={styles.step}>
      <span className={styles.number}>03</span><div className={styles.stepBody}><h2>Chọn ca còn chỗ</h2>
        <label>Ngày và giờ<select name="slotId" value={slotId} onChange={(event) => setSlotId(event.target.value)} required disabled={!locationId || !scenarioId || !playerCount}><option value="">{filteredSlots.length ? "Chọn ca" : "Chưa có ca phù hợp trong 14 ngày tới"}</option>{filteredSlots.map((slot) => <option key={slot.id} value={slot.id}>{new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(slot.startAt))} · {formatGathering(slot.seatsHeld, slot.scenarioId ? selectedScenario?.playersMin ?? null : null)} · còn {slot.seatsMax - slot.seatsHeld} chỗ</option>)}</select></label>
        {locationId && !filteredSlots.length && <p className={styles.note}>Lịch mới sẽ xuất hiện tại đây khi tiệm mở ca. Bạn có thể xem <Link href={selectedLocation ? `/co-so/${selectedLocation.slug}` : "/co-so"}>thông tin cơ sở</Link>.</p>}
      </div>
    </section>
    {selectedLocation && (selectedLocation.npcAvailable || selectedLocation.costumeAvailable) && <section className={styles.step}>
      <span className={styles.number}>04</span><div className={styles.stepBody}><h2>Thêm trải nghiệm</h2>
        {selectedLocation.npcAvailable && <label className={styles.check}><input type="checkbox" name="npcRequested" /> Yêu cầu thêm NPC <small>Tiệm xác nhận khả năng và chi phí.</small></label>}
        {selectedLocation.costumeAvailable && <label className={styles.check}><input type="checkbox" name="costumeRequested" /> Yêu cầu trang phục cổ trang <small>Tiệm xác nhận tình trạng và chi phí.</small></label>}
      </div>
    </section>}
    <section className={styles.step}>
      <span className={styles.number}>{selectedLocation && (selectedLocation.npcAvailable || selectedLocation.costumeAvailable) ? "05" : "04"}</span><div className={styles.stepBody}><h2>Để tiệm liên hệ</h2>
        <label>Họ tên<input name="name" autoComplete="name" minLength={2} maxLength={120} required /></label>
        <label>Số điện thoại<input name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="09xx xxx xxx" required /></label>
        <label className={styles.check}><input type="checkbox" name="consent" required /> Tôi đồng ý để tiệm liên hệ xác nhận yêu cầu. <Link href="/chinh-sach-bao-mat">Thông tin dữ liệu</Link></label>
        {turnstileSiteKey ? <div ref={turnstileRef} aria-label="Xác minh yêu cầu đặt lịch" /> : <p className={styles.error}>Tiệm chưa bật xác minh an toàn. Hiện chưa thể nhận yêu cầu đặt lịch.</p>}
        {turnstileError && <div><p className={styles.error} role="alert">Chưa xác minh được.</p><button className={styles.verifyRetry} type="button" onClick={() => { if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current); }}>Thử xác minh lại</button></div>}
        <input type="hidden" name="cf-turnstile-response" value={turnstileToken} />
        <p className={styles.error} aria-live="polite">{state.error}</p>
        <button className={styles.submit} type="submit" disabled={pending || !filteredSlots.length || !turnstileSiteKey || !turnstileToken}>{pending ? "Đang giữ chỗ…" : "Gửi yêu cầu giữ chỗ →"}</button>
        <p className={styles.note}>Yêu cầu sẽ ở trạng thái chờ tiệm xác nhận. Giá NPC/trang phục chưa bao gồm trong giá kịch bản.</p>
      </div>
    </section>
  </form>;
}
