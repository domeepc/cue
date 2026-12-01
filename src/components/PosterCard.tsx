import { useConvexAuth, useMutation } from "convex/react";
import { m } from "motion/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { useRequireSignIn } from "../App";
import { cn, posterSrcSet } from "../lib/format";
import { Link, navigate } from "../lib/router";
import { Icon } from "./icons";

// Plus and check share one shape (two strokes, same number of points), so the path morphs between them.
const PLUS = "M12 5L12 19M5 12L19 12";
const CHECK = "M5 12.5L9.5 17M9.5 17L19 7";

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
  const { isAuthenticated } = useConvexAuth();
  const requireSignIn = useRequireSignIn();
  const add = useMutation(api.lists.add);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const onAdd = () => {
    if (!isAuthenticated) return requireSignIn(`Sign in to add ${show.title} to your Watchlist.`);
    if (inList) return navigate(href); // already saved: open details, where status and removal live
    setPending(true);
    add({ showId: show._id }).finally(() => setPending(false));
  };

  const srcSet = posterSrcSet(show.posterPath);
  return (
    <article className="card-lift group flex flex-col gap-2.5">
      {/* The + button sits over the poster as a sibling of the link: a button can't live inside a link. */}
      <div className="relative">
        <Link
          to={href}
          aria-label={`Details for ${show.title}`}
          className="relative block aspect-[2/3] w-full overflow-hidden rounded-2xl bg-raised text-left ring-1 ring-white/[0.06] transition-shadow duration-300 group-hover:shadow-[0_18px_40px_rgba(0,0,0,0.55)]"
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
          {/* Shade the bottom edge so the rating and the + stay readable on bright posters. */}
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
          {show.rating > 0 && (
            <span className="absolute bottom-2.5 left-2 flex h-8 items-center gap-1 rounded-full bg-black/60 px-2.5 text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur-md">
              <Icon name="star" size={12} className="text-accent" />
              <span className="sr-only">Rated </span>
              {show.rating.toFixed(1)}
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
      <div className="min-w-0">
        <h3 className="truncate text-sm font-semibold">{show.title}</h3>
        <p className="mt-0.5 text-xs text-ink-3">
          {show.type === "tv" ? "Series" : "Film"}
          {show.year && ` · ${show.year}`}
        </p>
      </div>
    </article>
  );
}
