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
/** Frosted 36px pill with the score ring and coloured number. 18px radius: place it 6px from a 24px corner. */
export function RatingPill({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("flex h-9 items-center gap-1.5 rounded-full bg-black/55 pl-2 pr-3 text-[15px] font-semibold tabular-nums ring-1 ring-white/20 backdrop-blur-md", className)}>
      <ScoreRing rating={rating} />
      <span style={{ color: scoreColor(rating) }}>
        <span className="sr-only">Rated </span>
        {rating.toFixed(1)}
      </span>
    </span>
  );
}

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
          shows where the cursor lights it.
          Concentric corners, inner radius + padding = outer radius: the rating pill and the + circle are 36px tall
          (18px radius) and sit 6px from the edges, so the poster is 18 + 6 = 24px, and the glow edge 24 + 1 = 25px. */}
      <div className="magic-card rounded-[25px] p-px" onPointerMove={trackPointer}>
        {/* The + button sits over the poster as a sibling of the link: a button can't live inside a link. */}
        <div className="relative">
          <Link
            to={href}
            aria-label={`Details for ${show.title}`}
            className="relative block aspect-[2/3] w-full overflow-hidden rounded-[24px] bg-raised text-left"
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
            {show.rating > 0 && <RatingPill rating={show.rating} className="absolute bottom-1.5 left-1.5" />}
          </Link>
          <button
            type="button"
            onClick={onAdd}
            disabled={pending}
            aria-label={inList ? `${show.title} is in your lists. Open details` : `Add ${show.title} to Watchlist`}
            title={inList ? "In your lists" : "Add to Watchlist"}
            // The visible 36px circle sits 6px from the edges, level with the rating pill; ::before widens the tap area to 44px.
            className={cn(
              "group/add absolute bottom-1.5 right-1.5 flex size-9 items-center justify-center rounded-full before:absolute before:-inset-1 before:content-['']",
              pending && "opacity-60",
            )}
          >
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full ring-1 backdrop-blur-md transition-[background-color,color,box-shadow,transform] duration-200 group-hover/add:scale-110 group-active/add:scale-95",
                inList
                  ? "bg-accent text-bg ring-accent"
                  : "bg-black/55 text-white ring-white/20 group-hover/add:bg-accent group-hover/add:text-bg group-hover/add:ring-accent group-hover/add:shadow-[0_0_18px_rgba(242,184,75,0.55)]",
              )}
            >
              <m.svg
                viewBox="0 0 24 24"
                width={20}
                height={20}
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
            </span>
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
