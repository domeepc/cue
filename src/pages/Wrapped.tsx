import { useQuery } from "convex/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { api } from "../../convex/_generated/api";
import { Icon } from "../components/icons";
import { useRequireSignIn } from "../lib/session";
import { useMediaQuery, useTitle } from "../lib/hooks";
import { countryName, useRegion } from "../lib/region";
import { goBack, Link } from "../lib/router";
import { Big, buildSlides, Eyebrow, In, Line, type Slide } from "./WrappedSlides";

const SLIDE_MS = 6500;

/** Cue Wrapped: Spotify-Wrapped-style story slides of the viewer's stats. Tap/arrows to move, hold to pause, Esc to close. */
export function Wrapped({ token }: { token?: string }) {
  const region = useRegion();
  const own = useQuery(api.stats.wrapped, token ? "skip" : { region });
  const other = useQuery(api.stats.shared, token ? { token, region } : "skip");
  // undefined = loading, null = nothing to show (signed out, or a dead link)
  const w = token ? (other === undefined ? undefined : (other?.stats ?? null)) : own;
  const owner = other?.name;
  useTitle(owner ? `${owner}'s Cue Wrapped` : "Cue Wrapped");
  const requireSignIn = useRequireSignIn();
  const exit = () => goBack(token ? "/" : "/lists");
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const pressedAt = useRef(0);

  const slides: Slide[] | null =
    w === undefined
      ? null
      : token && w === null
        ? [
            {
              bg: "radial-gradient(120% 80% at 20% 10%, #6d3df5 0%, transparent 60%), #120d24",
              body: (
                <>
                  <In><Eyebrow>Cue Wrapped</Eyebrow></In>
                  <In d={1}><Big className="text-[clamp(3rem,12vw,6rem)]">This link is switched off.</Big></In>
                  <In d={2}><Line>Its owner stopped sharing it, or it was copied wrong.</Line></In>
                  <In d={3}>
                    <Link to="/wrapped" data-no-advance className="press inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#120d24]">
                      ✨ See your own Wrapped
                    </Link>
                  </In>
                </>
              ),
            },
          ]
        : w === null
        ? [
            {
              bg: "radial-gradient(120% 80% at 20% 10%, #6d3df5 0%, transparent 60%), radial-gradient(90% 70% at 90% 90%, #f2b84b 0%, transparent 55%), #120d24",
              body: (
                <>
                  <In><Eyebrow>Cue Wrapped</Eyebrow></In>
                  <In d={1}><Big className="text-[clamp(3rem,12vw,6rem)]">Sign in to see your Wrapped.</Big></In>
                  <In d={2}><Line>Wrapped is for Cue accounts. Lists you've made without one come with you when you sign up.</Line></In>
                  <In d={3}>
                    <button
                      type="button"
                      data-no-advance
                      onClick={() => requireSignIn("Sign in or create a free account to see your Cue Wrapped.")}
                      className="press inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#120d24]"
                    >
                      Sign in
                    </button>
                  </In>
                </>
              ),
            },
          ]
        : w.tracked === 0
        ? [
            {
              bg: "radial-gradient(120% 80% at 20% 10%, #6d3df5 0%, transparent 60%), #120d24",
              body: (
                <>
                  <In><Eyebrow>Cue Wrapped</Eyebrow></In>
                  <In d={1}><Big className="text-[clamp(3rem,12vw,6rem)]">Nothing to wrap yet.</Big></In>
                  <In d={2}><Line>Add a few shows to a list and track what you watch. Your stats will be waiting.</Line></In>
                  <In d={3}>
                    <Link to="/" data-no-advance className="press inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#120d24]">
                      Find something to watch
                    </Link>
                  </In>
                </>
              ),
            },
          ]
        : buildSlides(w, countryName(region), owner);
  const count = slides?.length ?? 0;
  const last = index >= count - 1;
  const go = (d: 1 | -1) => setIndex((i) => Math.min(Math.max(i + d, 0), Math.max(count - 1, 0)));

  // Page behind stays put; Esc closes, arrows/space move.
  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") exit();
      else if (e.key === "ArrowRight" || e.key === " ") (e.preventDefault(), go(1));
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  // Auto-advance like stories, unless held, on the last slide, or with reduced motion (then it's tap-only).
  useEffect(() => {
    if (!slides || held || last || reduce) return;
    const t = setTimeout(() => go(1), SLIDE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, held, last, reduce, count]);

  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-no-advance]")) return;
    pressedAt.current = e.timeStamp;
    setHeld(true);
  };
  const onUp = (e: PointerEvent) => {
    if (!held) return;
    setHeld(false);
    if (e.timeStamp - pressedAt.current > 300) return; // that was a hold-to-pause, not a tap
    const r = e.currentTarget.getBoundingClientRect();
    go(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
  };

  const slide = slides?.[index];
  return (
    <main id="main" className="fixed inset-0 z-50 overflow-hidden bg-[#0a0a0f] text-white" aria-roledescription="stories" aria-label={owner ? `${owner}'s Cue Wrapped` : "Cue Wrapped"}>
      {slide && <div key={`bg${index}`} className="wrap-bg absolute inset-0" style={{ background: slide.bg }} aria-hidden />}

      {/* Story progress: done, current (fills over SLIDE_MS, pauses while held) and upcoming. */}
      <div className="absolute inset-x-0 top-0 z-10 flex gap-1.5 gutter pt-[calc(env(safe-area-inset-top)+12px)]">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
            <span
              key={i === index ? `on${index}` : i}
              className="block h-full origin-left rounded-full bg-white"
              style={
                i < index || (i === index && (last || reduce))
                  ? undefined
                  : i === index
                    ? { animation: `story-fill ${SLIDE_MS}ms linear forwards`, animationPlayState: held ? "paused" : "running" }
                    : { transform: "scaleX(0)" }
              }
            />
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={exit}
        aria-label="Close Wrapped"
        className="press absolute right-[max(1rem,env(safe-area-inset-right))] top-[calc(env(safe-area-inset-top)+24px)] z-10 flex size-11 items-center justify-center frosted rounded-full hover:bg-white/20 sm:right-[max(2rem,env(safe-area-inset-right))]"
      >
        <Icon name="close" size={22} />
      </button>

      <section
        key={index}
        aria-live="polite"
        aria-label={`Slide ${index + 1} of ${count}`}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => setHeld(false)}
        className="relative flex h-full touch-manipulation select-none flex-col justify-center-safe gap-5 overflow-y-auto px-6 pb-[calc(env(safe-area-inset-bottom)+76px)] pt-24 sm:px-16 lg:px-24"
      >
        {slide ? slide.body : <p className="text-center text-white/60">Wrapping things up…</p>}
      </section>

      {/* Keyboard and screen-reader users get real buttons; taps use the left/right of the slide. */}
      <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+16px)] right-[max(1rem,env(safe-area-inset-right))] z-10 flex gap-2 sm:right-[max(2rem,env(safe-area-inset-right))]">
        <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous" className="press flex size-11 items-center justify-center frosted rounded-full hover:bg-white/20 disabled:opacity-30">
          <Icon name="chevronDown" size={20} className="rotate-90" />
        </button>
        <button type="button" onClick={() => go(1)} disabled={last} aria-label="Next" className="press flex size-11 items-center justify-center frosted rounded-full hover:bg-white/20 disabled:opacity-30">
          <Icon name="chevronDown" size={20} className="-rotate-90" />
        </button>
      </div>
    </main>
  );
}
