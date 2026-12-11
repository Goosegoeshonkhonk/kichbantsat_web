"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getSelectedCity, getServerCity, storeSelectedCity, subscribeToCity } from "./city-store";
import styles from "./city-selector.module.css";

const CITIES = [
  { id: "Hà Nội", label: "Hà Nội" },
  { id: "Thành phố Hồ Chí Minh", label: "TP. Hồ Chí Minh" },
  { id: "Hải Phòng", label: "Hải Phòng" },
  { id: "Bắc Ninh", label: "Bắc Ninh" },
] as const;
export function CitySelector() {
  const city = useSyncExternalStore(subscribeToCity, getSelectedCity, getServerCity);
  const [requestedOpen, setRequestedOpen] = useState(false);
  const open = city === null || requestedOpen;
  const firstOption = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstOption.current?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && city) setRequestedOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open, city]);

  function choose(nextCity: string) {
    storeSelectedCity(nextCity);
    setRequestedOpen(false);
  }

  return (
    <>
      <button className={styles.cityButton} type="button" onClick={() => setRequestedOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
        <span aria-hidden="true">⌖</span>{city ?? "Chọn thành phố"}
      </button>
      {open && (
        <div className={styles.backdrop}>
          <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="city-title" aria-describedby="city-description">
            <p className={styles.kicker}>CHỌN ĐIỂM ĐẾN</p>
            <h2 id="city-title">Bạn muốn khám phá ở đâu?</h2>
            <p id="city-description">Chọn thành phố để xem thông tin cơ sở phù hợp. Bạn có thể đổi lựa chọn bất kỳ lúc nào.</p>
            <div className={styles.options}>
              {CITIES.map((item, index) => (
                <button
                  key={item.id}
                  ref={index === 0 ? firstOption : undefined}
                  type="button"
                  aria-pressed={city === item.id}
                  onClick={() => choose(item.id)}
                >
                  <span>{item.label}</span><span aria-hidden="true">→</span>
                </button>
              ))}
            </div>
            {city && <button className={styles.cancel} type="button" onClick={() => setRequestedOpen(false)}>Giữ lựa chọn hiện tại</button>}
            <span className={styles.fileNumber}>XKS · 04 THÀNH PHỐ</span>
          </section>
        </div>
      )}
    </>
  );
}
