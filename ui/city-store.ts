const STORAGE_KEY = "kbs-selected-city";
const CITY_EVENT = "kbs:city-change";

const VALID_CITIES = new Set(["Hà Nội", "Thành phố Hồ Chí Minh", "Hải Phòng", "Bắc Ninh"]);

export function subscribeToCity(listener: () => void) {
  window.addEventListener(CITY_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CITY_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function getSelectedCity(): string | null {
  try {
    const city = window.localStorage.getItem(STORAGE_KEY);
    return city && VALID_CITIES.has(city) ? city : null;
  } catch {
    return null;
  }
}

export function getServerCity(): undefined {
  return undefined;
}

export function storeSelectedCity(city: string) {
  try { window.localStorage.setItem(STORAGE_KEY, city); } catch { /* Selection remains active for this visit. */ }
  window.dispatchEvent(new CustomEvent(CITY_EVENT, { detail: city }));
}
