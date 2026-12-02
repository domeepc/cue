// Cue Wrapped "watcher personalities". Checked from most to least specific: the first that fits wins.

export type PersonaStats = {
  tracked: number;
  episodes: number;
  finishedSeries: number;
  finishedFilms: number;
  dropped: number;
  watching: number;
  rated: number;
  avgRating: number | null;
  genreCount: number;
  decade: string | null;
  topGenres: { label: string; count: number }[];
};

export type Persona = { emoji: string; title: string; line: string };

/** Ratings need a few data points before they say anything about someone. */
export const MIN_RATED = 3;

// A clear favourite genre (at least 3 shows, and a third of everything tracked) earns its own personality.
const BY_GENRE: Record<string, Persona> = {
  Horror: { emoji: "🔪", title: "Fearless Viewer", line: "Lights off, volume up, never looks away." },
  Comedy: { emoji: "😂", title: "Laugh Chaser", line: "If it doesn't get a laugh, it doesn't get a second episode." },
  Crime: { emoji: "🕵️", title: "Armchair Detective", line: "Called the twist in episode two. Again." },
  Mystery: { emoji: "🕵️", title: "Armchair Detective", line: "Called the twist in episode two. Again." },
  Animation: { emoji: "🎨", title: "Toon Devotee", line: "Animation is a medium, not a genre. They'll tell you." },
  Documentary: { emoji: "🔎", title: "Fact Finder", line: "Watches to learn something. Usually does." },
  "Sci-fi": { emoji: "🚀", title: "Space Cadet", line: "Other worlds, other timelines, same couch." },
  Fantasy: { emoji: "🐉", title: "Realm Walker", line: "Maps at the front of the book? Even better on screen." },
  Romance: { emoji: "💘", title: "Hopeless Romantic", line: "Will-they-won't-they is the whole point." },
  Reality: { emoji: "🌴", title: "Drama Magnet", line: "Real people, unreal choices. Can't look away." },
};

export function persona(w: PersonaStats): Persona {
  const finished = w.finishedSeries + w.finishedFilms;
  const rated = w.avgRating !== null && w.rated >= MIN_RATED;
  const decadeYear = w.decade ? Number(w.decade.slice(0, 4)) : NaN;
  const fav = w.topGenres[0];

  if (w.episodes >= 300) return { emoji: "🧙", title: "Binge Wizard", line: "Whole seasons fall like dominoes." };
  if (decadeYear < 2000 && w.tracked >= 5) return { emoji: "📼", title: "Time Traveller", line: `Lives in the ${w.decade}. The classics never left.` };
  if (w.finishedFilms >= 5 && w.finishedFilms > w.finishedSeries * 2) return { emoji: "🎬", title: "Film Buff", line: "Two hours, one story, no cliffhangers. Tidy." };
  if (rated && w.avgRating! < 6) return { emoji: "🧐", title: "Tough Critic", line: "Hard to impress, impossible to fool." };
  if (rated && w.avgRating! >= 8.5) return { emoji: "🥰", title: "Big Softie", line: "If it's on, it's a favourite. We love that." };
  if (finished >= 5 && w.dropped === 0) return { emoji: "🏁", title: "Completionist", line: "Starts it, finishes it. Every single time." };
  if (w.watching >= 5) return { emoji: "🤹", title: "Plate Spinner", line: `${w.watching} shows on the go and somehow keeps track of all of them.` };
  if (w.dropped >= 3) return { emoji: "🚪", title: "Quick Quitter", line: "Life's too short for a boring second episode." };
  if (fav && fav.count >= 3 && fav.count * 3 >= w.tracked && BY_GENRE[fav.label]) return BY_GENRE[fav.label];
  if (w.genreCount >= 8) return { emoji: "🧭", title: "Genre Hopper", line: `${w.genreCount} genres and counting. No comfort zone required.` };
  if (w.tracked >= 20 && w.episodes < 50) return { emoji: "📚", title: "The Collector", line: "The list is the hobby. Watching is a bonus." };
  return { emoji: "🍿", title: "Comfort Watcher", line: "Knows what they like, and likes it a lot." };
}
