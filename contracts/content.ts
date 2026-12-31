/** A scenario as the guest site shows it on a card. Prices in dong, durations in minutes. */
export type ScenarioCard = {
  slug: string;
  name: string;
  lede: string | null;
  badge: string | null;
  coverUrl: string | null;
  sceneEffect?: string | null;
  coverAlt?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  priceDay: number;
  priceNight: number;
  playersMin: number;
  playersMax: number;
  durationMin: number;
  durationMax: number;
  genres: string[];
};

export type Venue = { hotline: string; openingHours: string };

export type PublicLocation = {
  city: string;
  name: string;
  slug: string;
  address: string;
  phone: string | null;
  openingHours: string | null;
  mapUrl: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  npcAvailable: boolean;
  costumeAvailable: boolean;
};

export type ScenarioDetails = ScenarioCard & {
  description: string | null;
  ageMin: number | null;
  difficulty: number;
  horror: number;
  locations: PublicLocation[];
};

export type LocationPageData = PublicLocation & { scenarios: ScenarioCard[] };

export type HomeData = {
  featured: ScenarioCard | null;
  scenarios: ScenarioCard[];
  venue: Venue;
  fonts?: import("./fonts").FontPair;
};
