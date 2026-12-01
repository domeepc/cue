import { useConvexAuth, useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { useRequireSignIn } from "../App";
import { cn, posterSrcSet } from "../lib/format";
import { Icon } from "./icons";

export function PosterCard({
  show,
  selected,
  inList,
  onOpen,
  eager,
}: {
  show: Doc<"shows">;
  selected: boolean;
  inList: boolean;
  onOpen: () => void;
  eager: boolean;
}) {
  const { isAuthenticated } = useConvexAuth();
  const requireSignIn = useRequireSignIn();
  const add = useMutation(api.lists.add);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const onAdd = () => {
    if (!isAuthenticated) return requireSignIn(`Sign in to add ${show.title} to your Watchlist.`);
    if (inList) return onOpen(); // already saved: open details, where status and removal live
    setPending(true);
    add({ showId: show._id }).finally(() => setPending(false));
  };

  const srcSet = posterSrcSet(show.posterPath);
  return (
    <article className="card-lift group flex flex-col gap-2.5">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Details for ${show.title}`}
        aria-current={selected || undefined}
        className={cn(
          "relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-raised text-left transition-shadow duration-300 group-hover:shadow-[0_18px_40px_rgba(0,0,0,0.55)]",
          selected ? "ring-2 ring-accent" : "ring-1 ring-white/[0.06]",
        )}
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
          <span className="flex size-full flex-col justify-between p-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-3">{show.type === "tv" ? "Series" : "Film"}</span>
            <span className="font-display text-xl font-semibold leading-tight tracking-[-0.02em]">{show.title}</span>
          </span>
        )}
      </button>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">{show.title}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-3">
            <Icon name="star" size={12} className="text-accent" />
            <span className="font-semibold text-ink">{show.rating ? show.rating.toFixed(1) : "–"}</span>
            {show.year && <span>· {show.year}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={pending}
          aria-label={inList ? `${show.title} is in your lists. Open details` : `Add ${show.title} to Watchlist`}
          className={cn(
            "press flex size-11 shrink-0 items-center justify-center rounded-full",
            inList ? "bg-accent text-bg" : "border border-line-2 bg-raised text-ink hover:border-ink-3",
            pending && "opacity-60",
          )}
        >
          <Icon name={inList ? "check" : "add"} size={20} />
        </button>
      </div>
    </article>
  );
}
