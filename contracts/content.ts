/** A scenario as the guest site shows it on a card. Prices in dong, durations in minutes. */
export type ScenarioCard = {
  slug: string;
  name: string;
  lede: string | null;
  badge: string | null;
  coverUrl: string | null;
  priceDay: number;
  priceNight: number;
  playersMin: number;
  playersMax: number;
  durationMin: number;
  durationMax: number;
  genres: string[];
};

export type Venue = { hotline: string; openingHours: string };

export type HomeData = {
  featured: ScenarioCard | null;
  scenarios: ScenarioCard[];
  venue: Venue;
};
