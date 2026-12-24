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

  return (
    <details className={styles.cityMenu}>
      <summary className={styles.cityButton}><span aria-hidden="true">⌖</span>{city==="Thành phố Hồ Chí Minh"?"TP.HCM":city??"Thành phố"}<span className={styles.chevron} aria-hidden="true">⌄</span></summary>
      <div className={styles.cityOptions}>
        <p>Đổi thành phố</p>
        <CityForms selected={city??undefined} />
      </div>
    </details>
  );
}
