import { useMutation } from "convex/react";
import { useState, type PointerEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { useEnsureUser } from "../lib/session";
import { cn, errorMessage, localToday, posterSrcSet, releaseBadge, scoreColor } from "../lib/format";
import { useRegion } from "../lib/region";
import { Link } from "../lib/router";
import { PosterToggle } from "./PosterToggle";
import { toast, toastError } from "./Toast";

/** Frosted 32px pill with the score ring and coloured number. 16px radius: place it 6px from a 22px corner. */
export function RatingPill({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("frosted flex h-8 items-center gap-1 rounded-full pl-1.5 pr-2.5 text-[0.8125rem] font-semibold tabular-nums", className)}>
      <ScoreRing rating={rating} />
      <span style={{ color: scoreColor(rating) }}>
        <span className="sr-only">Rated </span>
        {rating.toFixed(1)}
      </span>
    </span>
  );
}

/** A 15px version of the show page's score ring: filled to the rating, coloured by scoreColor. */
export function ScoreRing({ rating }: { rating: number }) {
  const color = scoreColor(rating);
  return (
    <svg viewBox="0 0 16 16" width={15} height={15} className="-rotate-90 shrink-0" aria-hidden>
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
  const region = useRegion();
  const ensureUser = useEnsureUser();
  const add = useMutation(api.lists.add);
  const removeShow = useMutation(api.lists.removeShow);
  const restore = useMutation(api.lists.restore);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  // Tick to add; once added, the check turns into a red X on hover and un-ticking takes it off your lists.
  const onToggle = async () => {
    setPending(true);
    try {
      if (inList) {
        const entries = await removeShow({ showId: show._id });
        toast(`Removed ${show.title} from your lists`, () => restore({ entries }));
      }
      else {
        await ensureUser(); // no account needed: an anonymous one is made on first use
        await add({ showId: show._id, region });
      }
    } catch (e) {
      toastError(errorMessage(e));
    } finally {
      setPending(false);
    }
  };

  const srcSet = posterSrcSet(show.posterPath);
  const badge = releaseBadge(show, localToday());
  return (
    <article className="card-lift group flex flex-col gap-2.5">
      {/* The poster is the card. Magic glow (see .magic-card in index.css): the 1px padding is an edge that only
          shows where the cursor lights it.
          Concentric corners, inner radius + padding = outer radius: the rating pill and the + circle are 32px tall
          (16px radius) and sit 6px from the edges, so the poster is 16 + 6 = 22px, and the glow edge 22 + 1 = 23px. */}
      <div className="magic-card rounded-[23px] p-px" onPointerMove={trackPointer}>
        {/* The + button sits over the poster as a sibling of the link: a button can't live inside a link. */}
        <div className="relative">
          <Link
            to={href}
            aria-label={`Details for ${show.title}${badge ? ` (${badge.label})` : ""}`}
            className="relative block aspect-[2/3] w-full overflow-hidden rounded-[22px] bg-raised text-left"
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
            {/* Top-left, 8px in: a 24px pill (12px radius) + 8px = 20px, just inside the 22px corner. */}
            {badge && (
              <span
                className={cn(
                  "absolute left-2 top-2 flex h-6 items-center rounded-full px-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.06em]",
                  // Dark glass, as on Shared: no gradient up here, so white text on the light .frosted vanishes on bright posters.
                  badge.kind === "new" ? "bg-accent text-bg shadow-[0_0_14px_rgba(242,184,75,0.45)]" : "frosted-dark bg-[rgb(12_12_16/0.8)] text-white",
                )}
              >
                {badge.label}
              </span>
            )}
            {show.rating > 0 && <RatingPill rating={show.rating} className="absolute bottom-1.5 left-1.5" />}
          </Link>
          {/* 6px from the edges, level with the rating pill. */}
          <PosterToggle
            kind="add"
            on={inList}
            pending={pending}
            label={inList ? `Remove ${show.title} from your lists` : `Add ${show.title} to Watchlist`}
            title={inList ? "Remove from your lists" : "Add to Watchlist"}
            onClick={onToggle}
            className="bottom-1.5 right-1.5"
          />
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
