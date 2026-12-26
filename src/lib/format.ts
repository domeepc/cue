import type { Id } from "../../convex/_generated/dataModel";

// TMDB image CDN. Paths are validated server-side to look like "/abc.jpg".
export const img = (path: string | undefined, size: "w92" | "w185" | "w342" | "w500" | "w780" | "w1280") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : undefined;

export const posterSrcSet = (path: string | undefined) =>
  path ? `${img(path, "w185")} 185w, ${img(path, "w342")} 342w, ${img(path, "w500")} 500w` : undefined;

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export type Status = "want" | "watching" | "finished" | "dropped";
export const STATUS_LABEL: Record<Status, string> = {
  want: "Want",
  watching: "Watching",
  finished: "Finished",
  dropped: "Dropped",
};

/** The next episode after the current one, rolling into the next season. Null when done. */
export function nextEpisode(e: { season: number; episode: number }, seasons: number[] | undefined) {
  if (!seasons?.length) return null;
  const inSeason = seasons[e.season - 1] ?? 0;
  if (e.episode < inSeason) return { season: e.season, episode: e.episode + 1 };
  if (e.season < seasons.length) return { season: e.season + 1, episode: 1 };
  return null;
}

/** An entry's place as `lists.update` arguments, taken before a change so Undo can put it back. */
export const placeOf = (e: { _id: Id<"entries">; season: number; episode: number; status: Status }) => ({ entryId: e._id, season: e.season, episode: e.episode, status: e.status });

type Airing = { seasons?: number[]; nextAir?: { season: number; episode: number; airDate: string } };

/** The show's next episode to air when `place` reaches it, i.e. that place can't be watched yet. Else undefined. */
export function unaired(place: { season: number; episode: number }, { nextAir }: Airing, today: string) {
  if (!nextAir || nextAir.airDate <= today) return undefined;
  return place.season > nextAir.season || (place.season === nextAir.season && place.episode >= nextAir.episode) ? nextAir : undefined;
}

/** The last episode that's out: where finishing a series puts you. Season 1, episode 0 when none is. */
export function lastAired(show: Airing & { seasons: number[] }, today: string) {
  const { seasons } = show;
  const end = { season: seasons.length, episode: seasons[seasons.length - 1] };
  const next = unaired(end, show, today);
  if (!next) return end;
  if (next.episode > 1) return { season: next.season, episode: next.episode - 1 };
  return next.season > 1 ? { season: next.season - 1, episode: seasons[next.season - 2] } : { season: 1, episode: 0 };
}

export function showMeta(s: { type: "tv" | "movie"; seasons?: number[]; runtime?: number; year?: string }) {
  const parts = [s.type === "tv" ? "Series" : "Film"];
  if (s.type === "tv" && s.seasons?.length) parts.push(plural(s.seasons.length, "season"));
  if (s.type === "movie" && s.runtime) parts.push(`${s.runtime} min`);
  if (s.year) parts.push(s.year);
  return parts.join(" · ");
}

export const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(n);

export function timeAgo(ms: number) {
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

/** "1 show", "3 shows". English only, like the rest of the copy. */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Turns a Convex error into the message we wrote for users, never a stack trace. */
export function errorMessage(e: unknown) {
  const data = (e as { data?: unknown })?.data;
  if (typeof data === "string") return data;
  return "Unable to finish that. Check your connection and try again.";
}

/**
 * True when Convex has switched the backend off for passing its usage limits. Browsers only get "Server Error", so
 * the sign is that `users.viewer` failed: it runs on every page and has nothing else to go wrong.
 */
export const isOverLimit = (e: unknown) => e instanceof Error && e.message.includes("[CONVEX Q(users:viewer)]");

/** 4/10 and below is violet, 9/10 and above is teal, blue in between: hue 280 → 160, clear of the danger red (5), the
 *  accent amber (39) and the "done" green (108), so a score never reads as an error, an action or "watched".
 *  Lightness 70% keeps every score ≥ 4.9:1 on bg, surface and raised. */
export const scoreColor = (rating: number) => `hsl(${280 - Math.round(Math.min(1, Math.max(0, (rating - 4) / 5)) * 120)} 78% 70%)`;

/** Today in the viewer's time zone, as YYYY-MM-DD. */
export const localToday = () => new Date().toLocaleDateString("en-CA");

const NEW_DAYS = 30;
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

type Releasable = { type: "tv" | "movie"; releaseDate?: string; latestSeason?: { n: number; airDate?: string } };

/**
 * Where a title stands on release, or null when it's neither fresh nor coming. "new": out in the last 30 days.
 * "soon": not out yet, or announced with no date. `season` is set for a series' later season (2 and up).
 */
export function releaseState(s: Releasable, today: string): { kind: "new" | "soon"; season?: number; date?: string } | null {
  const latest = s.type === "tv" ? s.latestSeason : undefined;
  const later = latest && latest.n > 1 ? latest.n : undefined;
  // A later season speaks for the series; otherwise its first episode, or an announced first season's date.
  const date = later ? latest!.airDate : (s.releaseDate ?? latest?.airDate);
  if (!date) return later || latest ? { kind: "soon", season: later } : null;
  if (date > today) return { kind: "soon", season: later, date };
  return daysBetween(date, today) <= NEW_DAYS ? { kind: "new", season: later, date } : null;
}

export type ReleaseBadge = { kind: "new" | "soon"; label: string };

/** The card badge: "New", "Upcoming", or for a series' later season "New S2" / "S2 soon". */
export function releaseBadge(s: Releasable, today: string): ReleaseBadge | null {
  const r = releaseState(s, today);
  if (!r) return null;
  if (r.kind === "new") return { kind: "new", label: r.season ? `New S${r.season}` : "New" };
  return { kind: "soon", label: r.season ? `S${r.season} soon` : "Upcoming" };
}

/** A day as "20 Nov 2026" in the viewer's locale. Noon, so no time zone moves it a day. */
export const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** The same as the badge, written out with its date for the show page, e.g. "Season 3 premieres 1 Feb 2027". */
export function releaseNote(s: Releasable, today: string): string | null {
  const r = releaseState(s, today);
  if (!r) return null;
  const film = s.type === "movie";
  const what = r.season ? `Season ${r.season}` : "Series";
  if (!r.date) return film ? "Coming soon" : `${what} coming soon`;
  const day = formatDate(r.date);
  if (r.kind === "new") return film ? `Released ${day}` : `${what} premiered ${day}`;
  return film ? `Releases ${day}` : `${what} premieres ${day}`;
}
