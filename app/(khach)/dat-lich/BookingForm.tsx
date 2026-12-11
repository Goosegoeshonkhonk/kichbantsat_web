"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { formatPlayers } from "@/ui/format";
import { submitBooking, type BookingActionState } from "./actions";
import styles from "@/ui/booking.module.css";

type LocationOption = { id: string; slug: string; city: string; name: string; npcAvailable: boolean; costumeAvailable: boolean };
type ScenarioOption = { id: string; slug: string; name: string; playersMin: number; playersMax: number; durationMin: number; durationMax: number };
type SlotOption = { id: string; locationId: string; scenarioId: string | null; startAt: string; endAt: string; seatsMax: number; seatsHeld: number };

export function BookingForm({ locations, scenarios, scenarioLocationLinks, slots, defaultLocation, defaultScenario, defaultSlot }: {
  locations: LocationOption[]; scenarios: ScenarioOption[]; scenarioLocationLinks: { scenarioId: string; locationId: string }[]; slots: SlotOption[]; defaultLocation?: string; defaultScenario?: string; defaultSlot?: string;
}) {
  const initialLocation = locations.find((location) => location.slug === defaultLocation);
  const initialScenario = scenarios.find((scenario) => scenario.slug === defaultScenario);
  const [city, setCity] = useState(initialLocation?.city ?? "");
  const [locationId, setLocationId] = useState(initialLocation?.id ?? "");
  const [scenarioId, setScenarioId] = useState(initialScenario?.id ?? "");
  const [slotId, setSlotId] = useState(defaultSlot ?? "");
  const [playerCount, setPlayerCount] = useState("");
  const [state, formAction, pending] = useActionState<BookingActionState, FormData>(submitBooking, {});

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

  return <form action={formAction} className={styles.form}>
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
        <label>Số người<select name="playerCount" value={playerCount} onChange={(event) => { setPlayerCount(event.target.value); setSlotId(""); }} required><option value="">Chọn số người</option>{selectedScenario && Array.from({ length: selectedScenario.playersMax - selectedScenario.playersMin + 1 }, (_, index) => selectedScenario.playersMin + index).map((count) => <option key={count} value={count}>{count} người</option>)}</select></label>
      </div>
    </section>
    <section className={styles.step}>
      <span className={styles.number}>03</span><div className={styles.stepBody}><h2>Chọn ca còn chỗ</h2>
        <label>Ngày và giờ<select name="slotId" value={slotId} onChange={(event) => setSlotId(event.target.value)} required disabled={!locationId || !scenarioId || !playerCount}><option value="">{filteredSlots.length ? "Chọn ca" : "Chưa có ca phù hợp trong 14 ngày tới"}</option>{filteredSlots.map((slot) => <option key={slot.id} value={slot.id}>{new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(slot.startAt))} · còn {slot.seatsMax - slot.seatsHeld} chỗ</option>)}</select></label>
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
        <p className={styles.error} aria-live="polite">{state.error}</p>
        <button className={styles.submit} type="submit" disabled={pending || !filteredSlots.length}>{pending ? "Đang giữ chỗ…" : "Gửi yêu cầu giữ chỗ →"}</button>
        <p className={styles.note}>Yêu cầu sẽ ở trạng thái chờ tiệm xác nhận. Giá NPC/trang phục chưa bao gồm trong giá kịch bản.</p>
      </div>
    </section>
  </form>;
}
