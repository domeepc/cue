import { useAction } from "convex/react";
import { m, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useCallback, useEffect, useState, type PointerEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { Dropdown, type DropdownOption } from "../components/Dropdown";
import { SlidingPill } from "../components/SlidingPill";
import { Icon } from "../components/icons";
import { BlurFade } from "../components/magicui/blur-fade";
import { PosterCard, RatingPill } from "../components/PosterCard";
import { sharedBrowse } from "../lib/browse";
import { cn, errorMessage, img, plural } from "../lib/format";
import { useDebounced, useEntriesByShow, useMediaQuery, useRowScroll } from "../lib/hooks";
import { countryName, useRegion } from "../lib/region";
import { navigate, setSearchParams, useSearchParam } from "../lib/router";
import { genreId, GENRES } from "../../convex/tmdbMap";
import { checkLimit } from "../components/UsageLimit";

type Mode = "trending" | "series" | "films";
const MODE_TYPE = { trending: undefined, series: "tv", films: "movie" } as const;
const MODES: { id: Mode; label: string }[] = [
  { id: "trending", label: "Trending" },
  { id: "series", label: "Series" },
  { id: "films", label: "Films" },
];
const DECADES: DropdownOption[] = [2020, 2010, 2000, 1990, 1980, 1970, 1960].map((d) => [d, `${d}s`]);
const RATINGS: DropdownOption[] = [[8, "8+ rating"], [7, "7+ rating"], [6, "6+ rating"]];
const SORTS: DropdownOption[] = [["popular", "Most popular"], ["rating", "Top rated"], ["newest", "Newest"]];
const FILTER_KEYS = ["genre", "decade", "rating", "sort"] as const;

// Last results per request, so coming back from a show page renders the grid at once and keeps the scroll spot.
const seen = new Map<string, Doc<"shows">[]>();
const num = (s: string) => (s ? Number(s) : undefined);

export function Discover() {
  const q = useSearchParam("q");
  const query = useDebounced(q.trim(), 250); // network only; the input itself updates instantly
  const typeParam = useSearchParam("type");
  const mode: Mode = typeParam === "series" || typeParam === "films" ? typeParam : "trending";
  const genre = useSearchParam("genre");
  const decade = useSearchParam("decade");
  const rating = useSearchParam("rating");
  const sortParam = useSearchParam("sort");
  const sort = sortParam === "rating" || sortParam === "newest" ? sortParam : undefined;
  const searching = query.length >= 2;
  const filterable = !searching;
  const type = MODE_TYPE[mode];

  const args = {
    // Search always asks for every type, the search box's own request, so both share one call; the tab filters below.
    mode: searching ? "trending" : mode,
    query: searching ? query : undefined,
    filters: filterable ? { genre: genre || undefined, decade: num(decade), minRating: num(rating), sort } : undefined,
  };
  const key = JSON.stringify(args);
  const [attempt, setAttempt] = useState(0);
  // `key` is the request the shows answer: until the new ones arrive, the old grid stays up, dimmed.
  const [result, setResult] = useState<{ key: string; shows?: Doc<"shows">[]; error?: string }>(() => ({ key, shows: seen.get(key) }));
  const browse = useAction(api.tmdb.browse);
  const byShow = useEntriesByShow();

  useEffect(() => {
    let live = true;
    setResult((r) => (seen.has(key) ? { key, shows: seen.get(key) } : { key: r.key, shows: r.shows }));
    sharedBrowse(browse, JSON.parse(key))
      .then((shows) => {
        seen.set(key, shows);
        if (live) setResult({ key, shows });
      })
      .catch((e) => {
        if (live) setResult({ key, error: errorMessage(e) });
        void checkLimit();
      });
    return () => {
      live = false;
    };
  }, [browse, key, attempt]);

  const shows = searching && type ? result.shows?.filter((s) => s.type === type) : result.shows;
  const loading = !result.error && (!shows || result.key !== key);
  const filtered = filterable && [genre, decade, rating, sortParam].some(Boolean);

  return (
    <main id="main" className="mx-auto max-w-[1360px] gutter pb-20 pt-10 sm:pt-14">
      {!searching && <Hero shows={shows} />}

      {/* Above the grid: card glows and lifted cards would otherwise paint over the pills and open menus. */}
      <div className="relative z-10 mb-7 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex rounded-full border border-line-2 p-[3px]" role="group" aria-label="Type">
            <SlidingPill active={mode} className="rounded-full bg-ink shadow-[0_0_14px_rgba(242,184,75,0.18)]" />
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                data-active={mode === m.id}
                // Keep the genre unless the new type doesn't have it (e.g. Horror on Series).
                onClick={() => {
                  const t = MODE_TYPE[m.id];
                  setSearchParams({ type: t ? m.id : undefined, genre: t && !genreId(genre, t) ? undefined : genre || undefined });
                }}
                className={cn(
                  "press relative h-8 rounded-full px-3.5 text-[0.8125rem] font-medium transition-colors duration-300",
                  mode === m.id ? "text-bg" : "text-ink-2 hover:text-ink",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          {searching ? (
            <p className="text-sm text-ink-3" aria-live="polite">
              {shows && !loading ? `${plural(shows.length, "result")} for “${query}”` : `Searching for “${query}”…`}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filters">
              {filtered && (
                <button
                  type="button"
                  onClick={() => setSearchParams(Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])))}
                  className="press h-10 rounded-full px-3 text-[0.8125rem] font-medium text-ink-3 hover:bg-hover hover:text-ink"
                >
                  Clear all
                </button>
              )}
              <Dropdown label="Decade" value={decade} onChange={(v) => setSearchParams({ decade: v })} options={[["", "Any year"], ...DECADES]} />
              <Dropdown label="Minimum rating" value={rating} onChange={(v) => setSearchParams({ rating: v })} options={[["", "Any rating"], ...RATINGS]} />
              <Dropdown label="Sort by" value={sort ?? "popular"} onChange={(v) => setSearchParams({ sort: v === "popular" ? undefined : v })} options={SORTS} />
            </div>
          )}
        </div>
        {filterable && (
          <ChipRow label="Genre">
            {[["", "All genres"] as const, ...Object.entries(GENRES).filter(([slug]) => !type || genreId(slug, type)).map(([slug, g]) => [slug, g.label] as const)].map(([slug, label]) => (
              <button
                key={slug}
                type="button"
                aria-pressed={genre === slug}
                data-active={genre === slug}
                onClick={() => setSearchParams({ genre: slug || undefined })}
                className={cn(
                  // The picked chip fades to amber in place (no highlight sliding across the row).
                  "press relative h-8 shrink-0 rounded-full px-3 text-[0.8125rem] font-medium transition-[background-color,color,box-shadow] duration-300",
                  genre === slug
                    ? "bg-accent text-bg shadow-[0_0_14px_rgba(242,184,75,0.3)]"
                    : "text-ink-2 ring-1 ring-inset ring-line hover:bg-white/[0.06] hover:text-ink hover:ring-accent/40",
                )}
              >
                {label}
              </button>
            ))}
          </ChipRow>
        )}
      </div>

      <section aria-label={searching ? "Search results" : "Shows"} aria-busy={loading} className={cn("transition-opacity duration-200", shows && loading && "opacity-50")}>
        {result.error ? (
          <div role="alert" className="flex flex-col items-start gap-4 rounded-3xl border border-line bg-surface p-8">
            <p className="text-ink-2">{result.error}</p>
            <button
              type="button"
              onClick={() => setAttempt((a) => a + 1)}
              className="press flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-bg"
            >
              <Icon name="refresh" size={18} /> Try again
            </button>
          </div>
        ) : !shows || (loading && shows.length === 0) ? (
          <Grid>
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2.5" aria-hidden>
                <div className="skeleton aspect-[2/3] rounded-[23px]" />
                <div className="mx-1 flex flex-col gap-1.5">
                  <div className="skeleton h-4 w-3/4 rounded" />
                  <div className="skeleton h-3 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </Grid>
        ) : shows.length === 0 ? (
          <div className="rounded-3xl border border-line bg-surface p-8">
            <p className="font-display text-2xl font-semibold tracking-[-0.02em]">{searching ? `Nothing found for “${query}”` : "Nothing matches these filters"}</p>
            <p className="mt-2 text-ink-2">{searching ? "Check the spelling, try the original title, or switch the type." : "Try a different genre or decade, or a lower rating."}</p>
          </div>
        ) : (
          <Grid>
            {shows.map((s, i) => (
              <BlurFade key={s._id} delay={Math.min(i * 0.03, 0.3)}>
                <PosterCard show={s} inList={byShow.has(s._id)} eager={i < 6} />
              </BlurFade>
            ))}
          </Grid>
        )}
      </section>
    </main>
  );
}

/** One line of chips that scrolls sideways: faded edges show there's more, arrows help mouse users. */
function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  const { row, left, right, update, scroll, maskImage } = useRowScroll<HTMLDivElement>();
  useEffect(() => {
    const el = row.current;
    // Start with the selected chip in view, e.g. after a reload on ?genre=western.
    const on = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && on) el.scrollLeft = on.offsetLeft - el.clientWidth / 3;
  }, [row]);
  // Centred on the chips, not the box: 4px top padding + half a 32px chip = 20px.
  const arrow = "absolute top-5 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full border border-line-2 bg-raised text-ink-2 shadow-lg hover:text-ink sm:flex hover:border-accent/40";

  return (
    <div className="relative -mx-4 sm:mx-0">
      <div
        ref={row}
        onScroll={update}
        role="group"
        aria-label={label}
        // Room on every side for the picked chip's glow (a scroller clips it), taken back with negative margins.
        className="relative -mt-2 flex gap-1.5 overflow-x-auto px-4 pb-3 pt-3 [scrollbar-width:none] sm:-mx-3 sm:px-3 [&::-webkit-scrollbar]:hidden"
        style={{ maskImage }}
      >
        {children}
      </div>
      {/* Keyboard users tab through the chips (focus scrolls them into view), so the arrows are mouse-only. */}
      {left && (
        <button type="button" tabIndex={-1} aria-hidden onClick={() => scroll(-1)} className={cn(arrow, "left-0")}>
          <Icon name="chevronDown" size={16} className="rotate-90" />
        </button>
      )}
      {right && (
        <button type="button" tabIndex={-1} aria-hidden onClick={() => scroll(1)} className={cn(arrow, "right-0")}>
          <Icon name="chevronDown" size={16} className="-rotate-90" />
        </button>
      )}
    </div>
  );
}

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))] sm:gap-x-4 sm:gap-y-7">{children}</div>
);

const HEADLINE = "Every show. Where to watch it. What you’ve seen.";

function Hero({ shows }: { shows?: Doc<"shows">[] }) {
  const reduce = useReducedMotion();
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)");
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 170, damping: 26 });
  const y = useSpring(my, { stiffness: 170, damping: 26 });
  const tilt = !reduce && fine;
  const wide = useMediaQuery("(min-width: 64rem)"); // lg. Not just hidden by CSS: phones would still download the posters

  // Additive only: pointer nudges the fan, and it settles back on leave, blur or tab switch.
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!tilt || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width - 0.5) * 2);
    my.set(((e.clientY - r.top) / r.height - 0.5) * 2);
  };
  const reset = useCallback(() => {
    mx.set(0);
    my.set(0);
  }, [mx, my]);
  useEffect(() => {
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [reset]);

  const fan = shows?.filter((s) => s.posterPath).slice(0, 3) ?? [];
  const country = countryName(useRegion());

  return (
    <section onPointerMove={onMove} onPointerLeave={reset} className="mb-14 grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_460px] xl:grid-cols-[minmax(0,1fr)_580px]">
      <div className="max-w-3xl">
        <p className="mb-4 text-[0.8125rem] font-semibold uppercase tracking-[0.08em] text-accent">Streaming in {country}</p>
        <h1 className="font-display text-[clamp(2.5rem,5.2vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance">
          <span className="sr-only">{HEADLINE}</span>
          {/* Decorative split for the word-by-word reveal; pure CSS so it never waits on JS. */}
          <span aria-hidden className="hero-words">
            {HEADLINE.split(" ").map((w, i) => (
              <span key={i} style={{ "--i": i } as React.CSSProperties}>
                {w}{" "}
              </span>
            ))}
          </span>
        </h1>
        <p className="hero-sub mt-6 max-w-md text-base leading-relaxed text-ink-2">
          Find where a show streams in {country}, track your progress episode by episode, and share your lists with friends.
        </p>
      </div>

      {wide && (
      <div className="relative isolate aspect-[4/3] w-full" role="group" aria-label="Trending this week">
        {/* Ambient light: a blurred copy of the middle poster tints the glow to match it. */}
        {fan[1] && (
          <img
            src={img(fan[1].posterPath, "w185")}
            alt=""
            aria-hidden
            className="hero-glow pointer-events-none absolute left-[18%] top-[8%] -z-10 h-[84%] w-[64%] rounded-full object-cover opacity-55 blur-[70px] saturate-150"
          />
        )}
        <span aria-hidden className="absolute inset-x-[14%] bottom-[2%] -z-10 h-[10%] rounded-[50%] bg-black/80 blur-2xl" />
        {fan.map((s, i) => (
          <FanPoster key={s._id} show={s} index={i} x={x} y={y} onOpen={() => navigate(`/show/${s._id}`)} />
        ))}
      </div>
      )}
    </section>
  );
}

// Percentages of the fan box, so it scales with the column. Middle card sits in front and highest.
const FAN = [
  { left: "3%", top: "15%", width: "33%", rotate: -11, depth: 10, z: "z-[1]" },
  { left: "30%", top: "3%", width: "40%", rotate: 0, depth: 22, z: "z-[3]" },
  { left: "64%", top: "15%", width: "33%", rotate: 11, depth: 14, z: "z-[2]" },
];

function FanPoster({ show, index, x, y, onOpen }: { show: Doc<"shows">; index: number; x: MotionValue<number>; y: MotionValue<number>; onOpen: () => void }) {
  const f = FAN[index];
  const tx = useTransform(x, (v) => v * f.depth);
  const ty = useTransform(y, (v) => v * f.depth * 0.6);
  // Three layers so the motions don't fight: pointer parallax, the deal-out on load, and hover lift.
  return (
    <m.div style={{ left: f.left, top: f.top, width: f.width, x: tx, y: ty }} className={cn("absolute hover:z-10", f.z)}>
      <m.div
        initial={{ opacity: 0, rotate: 0, x: index === 1 ? 0 : index === 0 ? "45%" : "-45%", y: 24 }}
        animate={{ opacity: 1, rotate: f.rotate, x: 0, y: 0 }}
        transition={{ type: "spring", bounce: 0.15, duration: 0.9, delay: 0.2 + Math.abs(index - 1) * 0.1 }}
      >
        <m.button
          type="button"
          onClick={onOpen}
          aria-label={`Details for ${show.title}`}
          whileHover={{ y: -14, scale: 1.04 }}
          whileTap={{ scale: 0.98 }}
          transition={{ type: "spring", bounce: 0.2, duration: 0.45 }}
          // Concentric with the rating pill: its 16px radius + 6px padding = 22px corners.
          className="group relative block w-full overflow-hidden rounded-[22px] shadow-[0_30px_70px_-10px_rgba(0,0,0,0.75)] ring-1 ring-white/15"
        >
          <img src={img(show.posterPath, "w500")} alt="" width={500} height={750} fetchPriority="high" className="aspect-[2/3] w-full object-cover" />
          {/* Glossy edge light, like a printed card. */}
          <span aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent mix-blend-overlay" />
          {/* Hover/focus only: the gradient, then the title and year above the rating pill, all fade in together. */}
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/90 via-black/45 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-[46px] flex flex-col items-start gap-0.5 px-3 text-left opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            <span className="font-display text-base font-semibold leading-tight tracking-[-0.01em] text-white">{show.title}</span>
            {show.year && <span className="text-xs text-white/75">{show.year}</span>}
          </span>
          {show.rating > 0 && (
            <RatingPill
              rating={show.rating}
              className="absolute bottom-1.5 left-1.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
            />
          )}
        </m.button>
      </m.div>
    </m.div>
  );
}
