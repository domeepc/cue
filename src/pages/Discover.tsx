import { useAction } from "convex/react";
import { m, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useCallback, useEffect, useState, type PointerEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { DetailsHost } from "../components/DetailsHost";
import { Icon } from "../components/icons";
import { BlurFade } from "../components/magicui/blur-fade";
import { PosterCard } from "../components/PosterCard";
import { cn, errorMessage, img } from "../lib/format";
import { useDebounced, useEntriesByShow, useMediaQuery } from "../lib/hooks";
import { useSearchParam } from "../lib/router";

type Mode = "trending" | "series" | "films";
const MODES: { id: Mode; label: string }[] = [
  { id: "trending", label: "Trending" },
  { id: "series", label: "Series" },
  { id: "films", label: "Films" },
];

export function Discover() {
  const q = useSearchParam("q");
  const query = useDebounced(q.trim(), 250); // network only; the input itself updates instantly
  const [mode, setMode] = useState<Mode>("trending");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ shows?: Doc<"shows">[]; error?: string }>({});
  const [selected, setSelected] = useState<Id<"shows">>();
  const browse = useAction(api.tmdb.browse);
  const byShow = useEntriesByShow();
  const desktop = useMediaQuery("(min-width: 1024px)");

  useEffect(() => {
    let live = true;
    setResult((r) => ({ shows: r.shows, error: undefined }));
    browse({ mode, query: query || undefined })
      .then((shows) => live && setResult({ shows }))
      .catch((e) => live && setResult({ error: errorMessage(e) }));
    return () => {
      live = false;
    };
  }, [browse, mode, query, attempt]);

  // On wide screens the panel is part of the layout, so start with the first show open.
  const shows = result.shows;
  useEffect(() => {
    if (desktop && shows?.length && !selected) setSelected(shows[0]._id);
  }, [desktop, shows, selected]);

  const close = useCallback(() => setSelected(undefined), []);
  const searching = query.length >= 2;

  return (
    <main id="main" className="mx-auto max-w-[1360px] px-4 pb-20 pt-10 sm:px-8 sm:pt-14">
      {!searching && <Hero shows={shows} onOpen={setSelected} />}

      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                "press h-10 rounded-full px-4 text-sm font-medium",
                mode === m.id ? "bg-ink text-bg" : "border border-line-2 text-ink-2 hover:bg-hover hover:text-ink",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
        {searching && (
          <p className="text-sm text-ink-3" aria-live="polite">
            {shows ? `${shows.length} result${shows.length === 1 ? "" : "s"} for “${query}”` : `Searching for “${query}”…`}
          </p>
        )}
      </div>

      <div className="flex items-start gap-8">
        <section aria-label={searching ? "Search results" : "Shows"} className="min-w-0 flex-1" aria-busy={!shows && !result.error}>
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
          ) : !shows ? (
            <Grid>
              {Array.from({ length: 12 }, (_, i) => (
                <div key={i} className="flex flex-col gap-2.5" aria-hidden>
                  <div className="skeleton aspect-[2/3] rounded-2xl" />
                  <div className="skeleton h-4 w-3/4 rounded" />
                </div>
              ))}
            </Grid>
          ) : shows.length === 0 ? (
            <div className="rounded-3xl border border-line bg-surface p-8">
              <p className="font-display text-2xl font-semibold tracking-[-0.02em]">Nothing found for “{query}”</p>
              <p className="mt-2 text-ink-2">Check the spelling, try the original title, or switch the filter.</p>
            </div>
          ) : (
            <Grid>
              {shows.map((s, i) => (
                <BlurFade key={s._id} delay={Math.min(i * 0.03, 0.3)} blur="0px" offset={10} direction="up" inView>
                  <PosterCard
                    show={s}
                    selected={selected === s._id}
                    inList={byShow.has(s._id)}
                    onOpen={() => setSelected(s._id)}
                    eager={i < 6}
                  />
                </BlurFade>
              ))}
            </Grid>
          )}
        </section>
        <DetailsHost showId={selected} onClose={close} />
      </div>
    </main>
  );
}

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] sm:gap-x-5">{children}</div>
);

const HEADLINE = "Every show. Where to watch it. What you’ve seen.";

function Hero({ shows, onOpen }: { shows?: Doc<"shows">[]; onOpen: (id: Id<"shows">) => void }) {
  const reduce = useReducedMotion();
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)");
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 170, damping: 26 });
  const y = useSpring(my, { stiffness: 170, damping: 26 });
  const tilt = !reduce && fine;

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

  return (
    <section onPointerMove={onMove} onPointerLeave={reset} className="mb-12 grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="max-w-3xl">
        <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-accent">Streaming in Croatia</p>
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
          Find where a show streams in Croatia, track your progress episode by episode, and share your lists with friends.
        </p>
      </div>

      <div className="relative hidden h-[300px] lg:block" role="group" aria-label="Trending this week">
        {fan.map((s, i) => (
          <FanPoster key={s._id} show={s} index={i} x={x} y={y} onOpen={() => onOpen(s._id)} />
        ))}
      </div>
    </section>
  );
}

const FAN = [
  { left: 30, rotate: -9, depth: 10, z: 1 },
  { left: 140, rotate: 0, depth: 22, z: 3 },
  { left: 250, rotate: 9, depth: 14, z: 2 },
];

function FanPoster({ show, index, x, y, onOpen }: { show: Doc<"shows">; index: number; x: MotionValue<number>; y: MotionValue<number>; onOpen: () => void }) {
  const f = FAN[index];
  const tx = useTransform(x, (v) => v * f.depth);
  const ty = useTransform(y, (v) => v * f.depth * 0.6);
  return (
    <m.button
      type="button"
      onClick={onOpen}
      aria-label={`Details for ${show.title}`}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", bounce: 0, duration: 0.6, delay: 0.15 + index * 0.08 }}
      style={{ left: f.left, zIndex: f.z, x: tx, y: ty, rotate: f.rotate }}
      whileTap={{ scale: 0.97 }}
      className="absolute top-4 w-[150px] overflow-hidden rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/10"
    >
      <img src={img(show.posterPath, "w342")} alt="" width={342} height={513} fetchPriority="high" className="aspect-[2/3] w-full object-cover" />
    </m.button>
  );
}
