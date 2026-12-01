// Pure mapping from TMDB JSON to our cache shape. No Convex imports, so tests can load it directly.

export type ShowType = "tv" | "movie";
export type ShowFields = {
  tmdbId: number;
  type: ShowType;
  title: string;
  year?: string;
  posterPath?: string;
  backdropPath?: string;
  overview: string;
  rating: number;
  voteCount: number;
  genres?: number[]; // TMDB genre ids
};

const str = (x: unknown) => (typeof x === "string" && x.length > 0 ? x : undefined);
const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
// TMDB image paths look like "/abc123.jpg"; anything else is dropped so it can't become a URL elsewhere.
const imgPath = (x: unknown) => (typeof x === "string" && /^\/[\w.-]+$/.test(x) ? x : undefined);

/** Maps a search/trending item. Returns null for people and malformed items. */
export function mapItem(raw: any, fallbackType?: ShowType): ShowFields | null {
  const type: unknown = raw?.media_type ?? fallbackType;
  if ((type !== "tv" && type !== "movie") || !Number.isInteger(raw?.id)) return null;
  const title = str(type === "tv" ? raw.name : raw.title);
  if (!title) return null;
  const date = str(type === "tv" ? raw.first_air_date : raw.release_date);
  return {
    tmdbId: raw.id,
    type,
    title: title.slice(0, 200),
    year: date?.slice(0, 4),
    posterPath: imgPath(raw.poster_path),
    backdropPath: imgPath(raw.backdrop_path),
    overview: (str(raw.overview) ?? "").slice(0, 2000),
    rating: Math.round(num(raw.vote_average) * 10) / 10,
    voteCount: num(raw.vote_count),
    // Lists give genre_ids, details give genres: [{ id, name }].
    genres: (Array.isArray(raw.genre_ids) ? raw.genre_ids : Array.isArray(raw.genres) ? raw.genres.map((g: any) => g?.id) : [])
      .filter((id: unknown) => Number.isInteger(id))
      .slice(0, 10),
  };
}

/** Only https links are kept, so stored data can never render as a javascript: href. */
export function safeLink(x: unknown): string | undefined {
  if (typeof x !== "string") return undefined;
  try {
    const u = new URL(x);
    return u.protocol === "https:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}

const KINDS = [
  ["flatrate", "Stream"],
  ["free", "Free"],
  ["ads", "Free with ads"],
  ["rent", "Rent"],
  ["buy", "Buy"],
] as const;

/** Merges a region's provider groups into one row per service, e.g. Apple TV → ["Rent", "Buy"]. */
export function mapProviders(region: any) {
  const byId = new Map<number, { id: number; name: string; logoPath?: string; kinds: string[] }>();
  for (const [key, label] of KINDS) {
    for (const p of Array.isArray(region?.[key]) ? region[key] : []) {
      if (!Number.isInteger(p?.provider_id) || !str(p.provider_name)) continue;
      const row = byId.get(p.provider_id) ?? { id: p.provider_id, name: p.provider_name, logoPath: imgPath(p.logo_path), kinds: [] as string[] };
      if (!row.kinds.includes(label)) row.kinds.push(label);
      byId.set(p.provider_id, row);
    }
  }
  return { link: safeLink(region?.link), items: [...byId.values()] };
}

/** Every country in a watch/providers response, keyed by ISO code. Anything that isn't a two-letter code is dropped. */
export function mapRegions(results: any) {
  const out: Record<string, ReturnType<typeof mapProviders>> = {};
  if (!results || typeof results !== "object") return out;
  for (const [code, region] of Object.entries(results)) if (/^[A-Z]{2}$/.test(code)) out[code] = mapProviders(region);
  return out;
}

/** Details response (with append_to_response=watch/providers) → fields to patch onto the cached show. */
export function mapDetails(raw: any, type: ShowType) {
  const seasons =
    type === "tv" && Array.isArray(raw?.seasons)
      ? raw.seasons
          .filter((s: any) => num(s?.season_number) > 0) // season 0 is "Specials"
          .sort((a: any, b: any) => a.season_number - b.season_number)
          .map((s: any) => num(s.episode_count))
      : undefined;
  return {
    ...mapItem(raw, type),
    seasons,
    // Films: their length. Series: one episode's (TMDB's episode_run_time is often empty now, so fall back to the latest episode).
    runtime:
      type === "movie"
        ? num(raw?.runtime) || undefined
        : num(raw?.episode_run_time?.[0]) || num(raw?.last_episode_to_air?.runtime) || undefined,
    regions: mapRegions(raw?.["watch/providers"]?.results),
  };
}

export type Sort = "popular" | "rating" | "newest";
export type Filters = { genre?: string; decade?: number; minRating?: number; sort?: Sort };

// One category per chip, mapped to TMDB's per-type genre ids (series lump some together, e.g. Sci-fi & Fantasy).
// shortcut: ids are hardcoded; fetch /genre/{type}/list if TMDB adds genres.
export const GENRES: Record<string, { label: string; movie?: number; tv?: number }> = {
  action: { label: "Action", movie: 28, tv: 10759 },
  adventure: { label: "Adventure", movie: 12, tv: 10759 },
  animation: { label: "Animation", movie: 16, tv: 16 },
  comedy: { label: "Comedy", movie: 35, tv: 35 },
  crime: { label: "Crime", movie: 80, tv: 80 },
  documentary: { label: "Documentary", movie: 99, tv: 99 },
  drama: { label: "Drama", movie: 18, tv: 18 },
  family: { label: "Family", movie: 10751, tv: 10751 },
  fantasy: { label: "Fantasy", movie: 14, tv: 10765 },
  "sci-fi": { label: "Sci-fi", movie: 878, tv: 10765 },
  horror: { label: "Horror", movie: 27 },
  thriller: { label: "Thriller", movie: 53 },
  mystery: { label: "Mystery", movie: 9648, tv: 9648 },
  romance: { label: "Romance", movie: 10749 },
  history: { label: "History", movie: 36 },
  war: { label: "War", movie: 10752, tv: 10768 },
  western: { label: "Western", movie: 37, tv: 37 },
  music: { label: "Music", movie: 10402 },
  kids: { label: "Kids", tv: 10762 },
  reality: { label: "Reality", tv: 10764 },
};

/** Our category label for a TMDB genre id ("Action" for 28 or 10759); undefined for ones we don't list. */
export function genreLabel(id: number, type: ShowType) {
  return Object.values(GENRES).find((g) => g[type] === id)?.label;
}

/** TMDB genre id for a category slug and type; undefined when unknown or that type has no such genre. */
export const genreId = (slug: string | undefined, type: ShowType) =>
  slug && Object.hasOwn(GENRES, slug) ? GENRES[slug][type] : undefined;

/** Alternates items from several ranked lists: a1, b1, a2, b2, … */
export const interleave = <T>(lists: T[][]): T[] =>
  Array.from({ length: Math.max(0, ...lists.map((l) => l.length)) }, (_, i) => lists.flatMap((l) => (i < l.length ? [l[i]] : [])))
    .flat();

/**
 * TMDB /discover params for the filters, or null when none is set (the caller then shows trending).
 * Out-of-range values are dropped rather than trusted. `today` is YYYY-MM-DD and hides unreleased titles.
 */
export function discoverParams(type: ShowType, f: Filters, today: string): Record<string, string> | null {
  const genre = genreId(f.genre, type);
  const decade = Number.isInteger(f.decade) && f.decade! % 10 === 0 && f.decade! >= 1900 && f.decade! <= 2100 ? f.decade : undefined;
  const minRating = f.minRating! > 0 && f.minRating! <= 10 ? f.minRating : undefined;
  const sort = f.sort ?? "popular";
  if (!genre && !decade && !minRating && sort === "popular") return null;

  const date = type === "tv" ? "first_air_date" : "primary_release_date";
  const end = decade ? `${decade + 9}-12-31` : today;
  const p: Record<string, string> = {
    include_adult: "false",
    sort_by: sort === "rating" ? "vote_average.desc" : sort === "newest" ? `${date}.desc` : "popularity.desc",
    // Rating filters need a vote floor, or the top is a wall of 10/10s with three votes.
    "vote_count.gte": sort === "rating" || minRating ? "200" : "10",
    [`${date}.lte`]: end < today ? end : today,
  };
  if (decade) p[`${date}.gte`] = `${decade}-01-01`;
  if (genre) p.with_genres = String(genre);
  if (minRating) p["vote_average.gte"] = String(minRating);
  return p;
}
