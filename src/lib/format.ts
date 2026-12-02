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

type Progressable = { status: Status; season: number; episode: number };

/** Episodes watched so far, from season/episode and the season episode counts. */
export function watched(e: Progressable, seasons: number[] | undefined): number {
  if (!seasons?.length) return 0;
  const total = seasons.reduce((a, b) => a + b, 0);
  if (e.status === "finished") return total;
  const before = seasons.slice(0, Math.max(0, e.season - 1)).reduce((a, b) => a + b, 0);
  return Math.min(total, before + e.episode);
}

/** The next episode after the current one, rolling into the next season. Null when done. */
export function nextEpisode(e: { season: number; episode: number }, seasons: number[] | undefined) {
  if (!seasons?.length) return null;
  const inSeason = seasons[e.season - 1] ?? 0;
  if (e.episode < inSeason) return { season: e.season, episode: e.episode + 1 };
  if (e.season < seasons.length) return { season: e.season + 1, episode: 1 };
  return null;
}

export function showMeta(s: { type: "tv" | "movie"; seasons?: number[]; runtime?: number; year?: string }) {
  const parts = [s.type === "tv" ? "Series" : "Film"];
  if (s.type === "tv" && s.seasons?.length) parts.push(`${s.seasons.length} season${s.seasons.length === 1 ? "" : "s"}`);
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

/** Turns a Convex error into the message we wrote for users, never a stack trace. */
export function errorMessage(e: unknown) {
  const data = (e as { data?: unknown })?.data;
  if (typeof data === "string") return data;
  return "Something went wrong. Try again.";
}


/** 4/10 and below is red, 9/10 and above is green, amber in between. */
export const scoreColor = (rating: number) => `hsl(${Math.round(Math.min(1, Math.max(0, (rating - 4) / 5)) * 120)} 78% 60%)`;

/** Today in the viewer's time zone, as YYYY-MM-DD. */
export const localToday = () => new Date().toLocaleDateString("en-CA");

const NEW_DAYS = 30;
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

export type ReleaseBadge = { kind: "new" | "soon"; label: string };

/**
 * The card badge for a fresh or coming release, or null. "New": out in the last 30 days. "Upcoming": a film or a
 * series' first season not out yet. A later season of a series: "S2 soon" before it starts, "New S2" for 30 days after.
 */
export function releaseBadge(
  s: { type: "tv" | "movie"; releaseDate?: string; latestSeason?: { n: number; airDate?: string } },
  today: string,
): ReleaseBadge | null {
  const latest = s.type === "tv" ? s.latestSeason : undefined;
  if (latest && latest.n > 1) {
    if (!latest.airDate || latest.airDate > today) return { kind: "soon", label: `S${latest.n} soon` };
    return daysBetween(latest.airDate, today) <= NEW_DAYS ? { kind: "new", label: `New S${latest.n}` } : null;
  }
  const date = s.releaseDate ?? latest?.airDate;
  // An announced first season with no date yet.
  if (!date) return latest ? { kind: "soon", label: "Upcoming" } : null;
  if (date > today) return { kind: "soon", label: "Upcoming" };
  return daysBetween(date, today) <= NEW_DAYS ? { kind: "new", label: "New" } : null;
}
