import { CITY_OPTIONS } from "@/contracts/city";
import styles from "./city-selector.module.css";

function CityForms({ selected }: { selected?: string }) {
  return (
    <div className={styles.options}>
      {CITY_OPTIONS.map((city) => (
        <form action="/api/city" method="post" key={city}>
          <input type="hidden" name="city" value={city} />
          <button type="submit" aria-current={selected === city ? "true" : undefined}>
            <span>{city}</span><span aria-hidden="true">→</span>
          </button>
        </form>
      ))}
    </div>
  );
}

export function CitySelector({ city }: { city: string | null }) {
  if (!city) {
    return (
      <div className={styles.backdrop}>
        <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="city-title" aria-describedby="city-description">
          <p className={styles.kicker}>CHỌN ĐIỂM ĐẾN</p>
          <h2 id="city-title">Bạn muốn khám phá ở đâu?</h2>
          <p id="city-description">Chọn thành phố để xem thông tin cơ sở phù hợp. Bạn có thể đổi lựa chọn bất kỳ lúc nào.</p>
          <CityForms />
          <span className={styles.fileNumber}>XKS · 04 THÀNH PHỐ</span>
        </section>
      </div>
    );
  }

  return (
    <details className={styles.cityMenu}>
      <summary className={styles.cityButton}><span aria-hidden="true">⌖</span>{city}<span className={styles.chevron} aria-hidden="true">⌄</span></summary>
      <div className={styles.cityOptions}>
        <p>Đổi thành phố</p>
        <CityForms selected={city} />
      </div>
    </details>
  );
}
