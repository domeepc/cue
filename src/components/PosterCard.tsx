import { useMutation } from "convex/react";
import { m } from "motion/react";
import { useState, type PointerEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { useEnsureUser } from "../App";
import { cn, posterSrcSet, scoreColor } from "../lib/format";
import { Link, navigate } from "../lib/router";

// Plus and check share one shape (two strokes, same number of points), so the path morphs between them.
const PLUS = "M12 5L12 19M5 12L19 12";
const CHECK = "M5 12.5L9.5 17M9.5 17L19 7";

/** An 18px version of the show page's score ring: filled to the rating, coloured red to green. */
function ScoreRing({ rating }: { rating: number }) {
  const color = scoreColor(rating);
  return (
    <svg viewBox="0 0 16 16" width={18} height={18} className="-rotate-90 shrink-0" aria-hidden>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-white/25" />
      <circle cx="8" cy="8" r="6" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" pathLength={1} strokeDasharray={`${rating / 10} 1`} />
    </svg>
  );
}

/** Feeds the cursor position to the card's glow (CSS variables, so no re-render per move). */
const trackPointer = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
};

export function PosterCard({
  show,
  inList,
  eager,
}: {
  show: Doc<"shows">;
  inList: boolean;
  eager: boolean;
}) {
  const href = `/show/${show._id}`;
  const ensureUser = useEnsureUser();
  const add = useMutation(api.lists.add);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const onAdd = async () => {
    if (inList) return navigate(href); // already saved: open details, where status and removal live
    setPending(true);
    try {
      await ensureUser(); // no account needed: an anonymous one is made on first use
      await add({ showId: show._id });
    } catch (e) {
      console.warn("Couldn't add to Watchlist:", e);
    } finally {
      setPending(false);
    }
  };

  const srcSet = posterSrcSet(show.posterPath);
  return (
    <article className="card-lift group flex flex-col gap-2.5">
      {/* The poster is the card. Magic glow (see .magic-card in index.css): the 1px padding is an edge that only
          shows where the cursor lights it. Corners: 16px outside, 16 − 1 = 15px on the poster. */}
      <div className="magic-card rounded-2xl p-px" onPointerMove={trackPointer}>
        {/* The + button sits over the poster as a sibling of the link: a button can't live inside a link. */}
        <div className="relative">
          <Link
            to={href}
            aria-label={`Details for ${show.title}`}
            className="relative block aspect-[2/3] w-full overflow-hidden rounded-[calc(16px-1px)] bg-raised text-left"
          >
            {srcSet && !failed ? (
              <img
                srcSet={srcSet}
                sizes="(min-width: 1024px) 200px, (min-width: 640px) 30vw, 45vw"
                src={srcSet.split(" ")[0]}
                alt=""
                width={342}
                height={513}
                loading={eager ? "eager" : "lazy"}
                fetchPriority={eager ? "high" : "auto"}
                decoding="async"
                onError={() => setFailed(true)}
                className="size-full object-cover"
              />
            ) : (
              <span className="flex size-full flex-col justify-end p-4">
                <span className="font-display text-xl font-semibold leading-tight tracking-[-0.02em]">{show.title}</span>
              </span>
            )}
            {/* Bottom gradient: the rating (left) and the + (right) sit on it, readable on any poster. */}
            <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black via-black/60 to-transparent" />
            {show.rating > 0 && (
              <span className="absolute bottom-[17px] left-3 flex items-center gap-1.5 text-[15px] font-semibold tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                <ScoreRing rating={show.rating} />
                <span style={{ color: scoreColor(show.rating) }}>
                  <span className="sr-only">Rated </span>
                  {show.rating.toFixed(1)}
                </span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={onAdd}
            disabled={pending}
            aria-label={inList ? `${show.title} is in your lists. Open details` : `Add ${show.title} to Watchlist`}
            className={cn(
              "absolute bottom-1 right-1 flex size-11 items-center justify-center rounded-full drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] transition-colors",
              inList ? "text-accent" : "text-white hover:text-accent",
              pending && "opacity-60",
            )}
          >
            <m.svg
              viewBox="0 0 24 24"
              width={26}
              height={26}
              aria-hidden
              initial={false}
              animate={{ rotate: inList ? 360 : 0 }}
              whileTap={{ scale: 0.8 }}
              transition={{ type: "spring", bounce: 0.35, duration: 0.55 }}
            >
              <m.path
                fill="none"
                stroke="currentColor"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={false}
                animate={{ d: inList ? CHECK : PLUS }}
                transition={{ type: "spring", bounce: 0.35, duration: 0.55 }}
              />
            </m.svg>
          </button>
        </div>
      </div>
      <div className="min-w-0 px-1">
        <h3 className="truncate text-sm font-semibold">{show.title}</h3>
        <p className="mt-0.5 truncate text-xs text-ink-3">
          {show.type === "tv" ? "Series" : "Film"}
          {show.year && ` · ${show.year}`}
        </p>
      </div>
    </article>
  );
}
