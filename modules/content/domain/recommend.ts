type Candidate = {
  name: string;
  slug: string;
  playersMin: number;
  playersMax: number;
  durationMax: number;
  priceDay: number;
  priceNight: number;
  horror: number;
  genres: string[];
  ageMin: number | null;
  beginner?: string;
};
type Preferences = {
  played?: number;
  genres: string[];
  skip: string[];
  avoidHorror: boolean;
  players?: number;
  minutes?: number;
  budget?: number;
  youngest?: number;
};

export function experience(played?: number) {
  return played == null ? "mixed" : played <= 2 ? "new" : played <= 5 ? "some" : played <= 12 ? "regular" : "many";
}

// Experience only changes the weight of the venue's beginner recommendation.
export function recommend<T extends Candidate>(cards: T[], p: Preferences) {
  const level = experience(p.played);
  const boost = { new: 3, some: 1, mixed: 0, regular: 0, many: 0 }[level];
  return cards
    .flatMap((card) => {
      if (
        p.skip.includes(card.slug) ||
        (p.avoidHorror && card.horror !== 0) ||
        (p.youngest && card.ageMin && p.youngest < card.ageMin) ||
        (p.players && (p.players < card.playersMin || p.players > card.playersMax)) ||
        (p.minutes && p.minutes < card.durationMax)
      )
        return [];
      const day = !p.budget || p.budget >= card.priceDay;
      const night = !p.budget || p.budget >= card.priceNight;
      if (!day && !night) return [];
      const genres = card.genres.filter((g) => p.genres.includes(g));
      const score = genres.length * 4 + (card.beginner ? boost : 0);
      return [{ card, score, genres, day, night }];
    })
    .sort((a, b) => b.score - a.score || a.card.name.localeCompare(b.card.name, "vi"))
    .slice(0, 3);
}
