// Pure mapping from TMDB JSON to our cache shape. No Convex imports, so tests can load it directly.

export type ShowType = "tv" | "movie";
export type ShowFields = {
  tmdbId: number;
  type: ShowType;
  title: string;
  year?: string;
  releaseDate?: string; // YYYY-MM-DD: a film's release, a series' first episode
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
const isoDate = (x: unknown) => str(x)?.match(/^\d{4}-\d{2}-\d{2}$/)?.[0];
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
    releaseDate: isoDate(date),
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

export type LatestSeason = { n: number; airDate?: string };

/**
 * A series' newest season (TMDB numbering) and its premiere date, from a /tv/{id} response. An announced season
 * often has no date yet; on a show that has ended, an undated season is a leftover, so there is none.
 */
export function mapLatestSeason(raw: any): LatestSeason | undefined {
  const seasons = (Array.isArray(raw?.seasons) ? raw.seasons : []).filter((s: any) => Number.isInteger(s?.season_number) && s.season_number > 0);
  const last = seasons.sort((a: any, b: any) => b.season_number - a.season_number)[0];
  if (!last) return undefined;
  const next = raw?.next_episode_to_air;
  const premiere = next?.season_number === last.season_number && next?.episode_number === 1 ? isoDate(next.air_date) : undefined;
  const airDate = isoDate(last.air_date) ?? premiere;
  if (!airDate && /^(ended|canceled)$/i.test(str(raw?.status) ?? "")) return undefined;
  return airDate ? { n: last.season_number, airDate } : { n: last.season_number };
}

export type NextAir = { season: number; episode: number; airDate: string };

/** The next episode to air, from a /tv/{id} response. */
function mapNextAir(raw: any): NextAir | undefined {
  const next = raw?.next_episode_to_air;
  const airDate = isoDate(next?.air_date);
  return airDate && num(next.season_number) > 0 && num(next.episode_number) > 0 ? { season: next.season_number, episode: next.episode_number, airDate } : undefined;
}

/** The first episode after `today`, from an episode group's seasons (numbered differently from next_episode_to_air). */
export function groupNextAir(bySeason: Episode[][], today: string): NextAir | undefined {
  for (const [i, episodes] of bySeason.entries()) {
    const ep = episodes.find((e) => e.airDate && e.airDate > today);
    if (ep) return { season: i + 1, episode: ep.n, airDate: ep.airDate! };
  }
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
  // An announced season is listed with 0 episodes until TMDB has them: there's nothing in it to watch yet.
  while (seasons?.at(-1) === 0) seasons.pop();
  return {
    ...mapItem(raw, type),
    seasons,
    latestSeason: type === "tv" ? mapLatestSeason(raw) : undefined,
    nextAir: type === "tv" ? mapNextAir(raw) : undefined,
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

/** "Directed by" (films) or "Created by" (series) names, and the studio: a series' first network, else the first production company. */
export function mapCredits(raw: any, type: ShowType) {
  const names = (xs: unknown) => (Array.isArray(xs) ? xs.map((x: any) => str(x?.name)).filter((n): n is string => !!n) : []);
  const makers =
    type === "movie"
      ? names((Array.isArray(raw?.credits?.crew) ? raw.credits.crew : []).filter((c: any) => c?.job === "Director"))
      : names(raw?.created_by);
  const studio = (type === "tv" ? names(raw?.networks)[0] : undefined) ?? names(raw?.production_companies)[0];
  return { makers: [...new Set(makers)].slice(0, 3).map((n) => n.slice(0, 80)), ...(studio ? { studio: studio.slice(0, 80) } : {}) };
}

/** Top-billed actors. Series use aggregate_credits, which covers every season (credits has only the latest one's cast). */
export function mapCast(raw: any, type: ShowType) {
  const cast: any[] = (type === "movie" ? raw?.credits : raw?.aggregate_credits)?.cast ?? [];
  return cast
    .filter((c) => Number.isInteger(c?.id) && str(c.name))
    .sort((a, b) => num(a.order) - num(b.order))
    .slice(0, 15)
    .map((c) => ({ id: c.id as number, name: c.name.slice(0, 80) as string, character: str(c.character ?? c.roles?.[0]?.character)?.slice(0, 80), photoPath: imgPath(c.profile_path) }));
}

/** TMDB's recommendations for a title, best match first. */
export const mapSimilar = (raw: any, type: ShowType): ShowFields[] =>
  (Array.isArray(raw?.recommendations?.results) ? raw.recommendations.results : [])
    .filter((r: any) => !r?.adult)
    .map((r: unknown) => mapItem(r, type))
    .filter((s: ShowFields | null) => s !== null)
    .slice(0, 12);

// Episode group types that order a show by seasons: 1 original air date, 4 digital (e.g. Netflix "Parts"), 6 production, 7 TV.
const SEASON_GROUP_TYPES = new Set([1, 4, 6, 7]);

/**
 * TMDB sometimes folds a show into fewer seasons than people know it by (Money Heist: 3 seasons, 5 Netflix "Parts").
 * Picks the episode group that holds exactly the same episodes in more seasons, or undefined to keep TMDB's seasons.
 */
export function pickEpisodeGroup(raw: any): string | undefined {
  const episodes = num(raw?.number_of_episodes);
  const seasons = num(raw?.number_of_seasons);
  const groups: any[] = Array.isArray(raw?.episode_groups?.results) ? raw.episode_groups.results : [];
  const fits = groups.filter(
    (g) => SEASON_GROUP_TYPES.has(g?.type) && typeof g?.id === "string" && /^\w+$/.test(g.id) && episodes > 0 && g.episode_count === episodes && g.group_count > seasons,
  );
  // The fewest seasons of those that split more finely: the closest to TMDB's own numbering.
  return fits.sort((a, b) => a.group_count - b.group_count)[0]?.id;
}

export type Episode = { n: number; name: string; overview: string; airDate?: string; stillPath?: string; runtime?: number; rating?: number };

const mapEpisode = (e: any, n: number): Episode => ({
  n,
  name: (str(e?.name) ?? `Episode ${n}`).slice(0, 200),
  overview: (str(e?.overview) ?? "").slice(0, 1000),
  airDate: str(e?.air_date)?.match(/^\d{4}-\d{2}-\d{2}$/)?.[0],
  stillPath: imgPath(e?.still_path),
  runtime: num(e?.runtime) || undefined,
  // TMDB average; left out under 5 votes, where it says little.
  rating: num(e?.vote_count) >= 5 && num(e?.vote_average) > 0 ? Math.round(num(e.vote_average) * 10) / 10 : undefined,
});

/** A /tv/{id}/season/{n} response → its episodes, numbered as TMDB does. */
export const mapSeason = (raw: any): Episode[] =>
  (Array.isArray(raw?.episodes) ? raw.episodes : []).map((e: any) => mapEpisode(e, num(e?.episode_number))).filter((e: Episode) => e.n > 0);

/** An episode group's details → one episode list per season, in the group's order, numbered from 1. Specials are left out. */
export function mapGroupSeasons(raw: any): Episode[][] {
  return (Array.isArray(raw?.groups) ? raw.groups : [])
    .slice()
    .sort((a: any, b: any) => num(a?.order) - num(b?.order))
    .map((g: any) =>
      (Array.isArray(g?.episodes) ? g.episodes : [])
        .filter((e: any) => num(e?.season_number) > 0)
        .sort((a: any, b: any) => num(a?.order) - num(b?.order))
        .map((e: any, i: number) => mapEpisode(e, i + 1)),
    )
    .filter((s: Episode[]) => s.length > 0);
}

/** Moves a place in a show (season, episode) to the same episode under different season lengths. */
export function remapPlace(place: { season: number; episode: number }, from: number[], to: number[]) {
  let abs = from.slice(0, Math.max(0, place.season - 1)).reduce((a, b) => a + b, 0) + place.episode;
  if (abs <= 0 || !to.length) return { season: 1, episode: 0 };
  for (let i = 0; i < to.length; i++) {
    if (abs <= to[i]) return { season: i + 1, episode: abs };
    abs -= to[i];
  }
  return { season: to.length, episode: to[to.length - 1] };
}

/** Episodes watched, from the entry's place and the season sizes. Finished with no place (S1 E0) means all of them. */
export function episodesWatched(e: { status: string; season: number; episode: number }, seasons: number[] | undefined) {
  if (!seasons?.length) return 0;
  const total = seasons.reduce((a, b) => a + b, 0);
  if (e.status === "finished" && e.season === 1 && e.episode === 0) return total;
  const before = seasons.slice(0, Math.max(0, e.season - 1)).reduce((a, b) => a + b, 0);
  return Math.min(total, before + e.episode);
}
