// TMDB has no per-service links to a title, so for the big services we open their own search for it:
// one click lands on the show instead of the service's home page. Everything else falls back to the
// TMDB/JustWatch page for the show, which links to every service. Matched by name because services
// have several TMDB ids ("Netflix", "Netflix Standard with Ads"); "HBO Max Amazon Channel" is on Prime Video.
// shortcut: big services only; add an entry when someone asks for theirs.
const SEARCH: [RegExp, string][] = [
  [/netflix/i, "https://www.netflix.com/search?q="],
  [/amazon|prime video/i, "https://www.primevideo.com/search/ref=atv_nb_sr?phrase="],
  [/disney/i, "https://www.disneyplus.com/search?q="],
  [/apple tv/i, "https://tv.apple.com/search?term="],
  [/youtube/i, "https://www.youtube.com/results?search_query="],
  [/google play/i, "https://play.google.com/store/search?c=movies&q="],
  [/crunchyroll/i, "https://www.crunchyroll.com/search?q="],
  [/mubi/i, "https://mubi.com/search/films?query="],
];

/** Where clicking a service should go for this title: its search page, or `fallback` (the JustWatch page). */
export function providerLink(service: string, title: string, fallback?: string): { href: string; direct: boolean } | undefined {
  const hit = SEARCH.find(([re]) => re.test(service));
  if (hit) return { href: hit[1] + encodeURIComponent(title), direct: true };
  return fallback ? { href: fallback, direct: false } : undefined;
}
