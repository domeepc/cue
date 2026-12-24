import { useAction, useConvex } from "convex/react";
import { memo, useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import type { ListShow } from "../../convex/lists";
import { Icon } from "../components/icons";
import { MorphCheck } from "../components/MorphCheck";
import { toast, toastError } from "../components/Toast";
import { cn, errorMessage, formatDate, img, lastAired, localToday, nextEpisode, placeOf, showMeta, STATUS_LABEL, unaired } from "../lib/format";
import { episodesWatched } from "../../convex/tmdbMap";
import { useUpdateEntry } from "../lib/hooks";
import { providerLink } from "../lib/providers";
import { useRegion } from "../lib/region";
import { navigate } from "../lib/router";

// Rows fetch missing seasons one at a time: a long list at once would use up the user's share of TMDB requests, and the rest would fail.
let refreshes = Promise.resolve<unknown>(undefined);

/**
 * One show in a list, after Hulu's "WATCHING / UP NEXT" rows and Prime Video's circular episode actions:
 * an eyebrow says what's next, and the round button marks it watched while its ring shows overall progress.
 * Concentric corners, inner radius + padding = outer radius: poster 9px + 12px padding + 1px border = 22px card.
 * Memoized, and off-screen rows aren't drawn (content-visibility): a list can hold hundreds.
 */
export const Row = memo(function Row({ entry }: { entry: Doc<"entries"> & { show: ListShow | null } }) {
  const convex = useConvex();
  const update = useUpdateEntry();
  const save = (patch: Omit<Parameters<typeof update>[0], "entryId">) => update({ entryId: entry._id, ...patch }).catch((e) => toastError(errorMessage(e)));
  const refresh = useAction(api.tmdb.refresh);
  const show = entry.show!;
  const seasons = show.seasons;
  // Shows added from Discover or search have no seasons until their details load; without them the row has no
  // episode or finish buttons. Fetch them here instead of waiting for the show page to be opened.
  const needsSeasons = show.type === "tv" && !seasons?.length;
  useEffect(() => {
    if (needsSeasons) refreshes = refreshes.then(() => refresh({ id: show._id })).catch(() => {}); // the row still works, just without episode buttons
  }, [needsSeasons, show._id, refresh]);
  const total = seasons?.reduce((a, b) => a + b, 0) ?? 0;
  const seen = episodesWatched(entry, seasons);
  const finished = entry.status === "finished";
  const next = show.type === "tv" && !finished ? nextEpisode(entry, seasons) : null;
  const today = localToday();
  const airs = next && unaired(next, show, today);
  const end = seasons?.length ? lastAired({ ...show, seasons }, today) : null;
  const pct = finished ? 1 : total ? seen / total : 0;
  const region = useRegion(); // outside the ?. below: optional chaining would skip the hook call
  const onOpen = () => {
    // Keep this page's data live for a while, so coming back shows the list at once, at the same scroll spot.
    const extendSubscriptionFor = 5 * 60_000;
    convex.prewarmQuery({ query: api.lists.mine, args: {}, extendSubscriptionFor });
    convex.prewarmQuery({ query: api.lists.myEntries, args: {}, extendSubscriptionFor });
    convex.prewarmQuery({ query: api.lists.entries, args: { listId: entry.listId, region }, extendSubscriptionFor });
    navigate(`/show/${show._id}`);
  };
  const here = show.regions?.[region];
  const service = here?.items.find((p) => p.kinds.includes("Stream"))?.name ?? here?.items[0]?.name;
  const serviceLink = service ? providerLink(service, show.title, here?.link) : undefined;

  const [eyebrow, tone] = finished
    ? [`Finished${entry.rating ? ` · you rated it ${entry.rating}` : ""}`, "text-done"]
    : next && airs
      ? [`S${next.season} E${next.episode} airs ${formatDate(airs.airDate)}`, "text-accent"]
      : next
        ? [seen === 0 ? `Start with S${next.season} E${next.episode}` : `Up next · S${next.season} E${next.episode}`, "text-accent"]
        : [STATUS_LABEL[entry.status], "text-ink-3"];
  const detail = show.type === "tv" && total ? `${seen} of ${total} episodes · ${show.year ?? ""}`.replace(/ · $/, "") : showMeta(show);

  return (
    <div className="flex items-center gap-3 rounded-[22px] border border-line bg-surface p-3 transition-colors [contain-intrinsic-block-size:auto_122px] [content-visibility:auto] hover:border-line-2 hover:bg-raised sm:gap-4">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-4 text-left" aria-label={`Details for ${show.title}`}>
        {show.posterPath ? (
          <img src={img(show.posterPath, "w185")} alt="" width={64} height={96} loading="lazy" decoding="async" className="h-24 w-16 shrink-0 rounded-[9px] object-cover" />
        ) : (
          <span className="h-24 w-16 shrink-0 rounded-[9px] bg-raised" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-[0.6875rem] font-semibold uppercase tracking-[0.08em]", tone)}>{eyebrow}</span>
          <span className="mt-1 block truncate text-base font-semibold">{show.title}</span>
          <span className="mt-1 block truncate text-[0.8125rem] text-ink-3">{detail}</span>
        </span>
      </button>

      {service &&
        (serviceLink ? (
          <a
            href={serviceLink.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Watch ${show.title} on ${service} (opens in a new tab)`}
            className="press hidden h-9 items-center gap-1.5 rounded-full border border-line-2 px-3 text-[0.8125rem] text-ink-2 hover:border-ink-3 hover:text-ink sm:flex"
          >
            {service} <Icon name="open" size={12} />
          </a>
        ) : (
          <span className="hidden h-9 items-center rounded-full border border-line-2 px-3 text-[0.8125rem] text-ink-2 sm:flex">{service}</span>
        ))}

      {show.type === "tv" && !finished && total > 0 && (
        <button
          type="button"
          onClick={() => {
            const before = placeOf(entry);
            void update({ entryId: entry._id, status: "finished" })
              .then(() => toast(`Marked ${show.title} as watched`, () => update(before)))
              .catch((e) => toastError(errorMessage(e)));
          }}
          aria-label={`Mark ${show.title} as watched`}
          title="Mark series as watched"
          // Same 48px round shape as the progress ring next to it. Not on phones: it squeezed out the title, and the show page has it.
          className="press hidden size-12 shrink-0 items-center justify-center rounded-full text-ink-2 ring-1 ring-inset ring-line-2 hover:bg-hover hover:text-ink sm:flex"
        >
          <Icon name="tv" size={18} />
        </button>
      )}

      {finished ? (
        <ProgressRing
          pct={1}
          done
          label={`${show.title}: finished. Unmark`}
          // Un-finishing a series steps back one episode; a film goes back to "Want".
          onClick={() =>
            save(
              show.type === "tv" && end
                ? { status: "watching", season: end.season, episode: Math.max(0, end.episode - 1) }
                : { status: "want" },
            )
          }
        >
          <Icon name="check" size={18} />
        </ProgressRing>
      ) : next && !airs ? (
        <ProgressRing
          pct={pct}
          label={`Mark S${next.season} E${next.episode} of ${show.title} as watched (${seen} of ${total} watched)`}
          // Ticking the last episode finishes the series, as on the show page.
          onClick={() => save({ ...next, status: nextEpisode(next, seasons) ? "watching" : "finished" })}
        >
          <Icon name="check" size={18} />
        </ProgressRing>
      ) : show.type === "movie" ? (
        <ProgressRing pct={0} label={`Mark ${show.title} as watched`} onClick={() => save({ status: "finished" })}>
          <Icon name="check" size={18} />
        </ProgressRing>
      ) : (
        <ProgressRing pct={pct} label={`Where to watch ${show.title}`} onClick={onOpen}>
          <Icon name="open" size={16} />
        </ProgressRing>
      )}
    </div>
  );
});

/**
 * A 48px round action wrapped in a ring that fills with progress (amber, green when done). Static when there's no onClick.
 * A done one with onClick un-marks: on hover its check morphs into a red X.
 */
function ProgressRing({ pct, done = false, label, onClick, children }: { pct: number; done?: boolean; label: string; onClick?: () => void; children: React.ReactNode }) {
  const [hover, setHover] = useState(false); // mouse only: a tap shouldn't leave the X showing
  const ring = (
    <svg viewBox="0 0 48 48" className="absolute inset-0 size-12 -rotate-90" aria-hidden>
      <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-white/[0.08]" />
      {pct > 0 && (
        <circle
          cx="24"
          cy="24"
          r="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${pct} 1`}
          className={cn(
            "transition-[stroke-dasharray,opacity] duration-500 ease-out",
            done ? "text-done" : "text-accent",
            done && hover && onClick && "opacity-0", // un-marking: the full ring goes with the check
          )}
        />
      )}
    </svg>
  );
  // The face sits 6px inside the ring: 36px across, centred in 48px.
  const face = "flex size-9 items-center justify-center rounded-full transition-[background-color,color,transform] duration-200";
  if (!onClick) {
    return (
      <span role="img" aria-label={label} className="relative flex size-12 shrink-0 items-center justify-center">
        {ring}
        <span className={cn(face, "bg-done/15 text-done")}>{children}</span>
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      aria-label={label}
      title={label}
      className="press group/ring relative flex size-12 shrink-0 items-center justify-center rounded-full"
    >
      {ring}
      {done ? (
        <span className={cn(face, hover ? "bg-danger/15 text-danger" : "bg-done/15 text-done")}>
          <MorphCheck undo={hover} />
        </span>
      ) : (
        <span className={cn(face, "bg-raised text-ink-2 ring-1 ring-line-2 group-hover/ring:scale-105 group-hover/ring:bg-accent group-hover/ring:text-bg group-hover/ring:ring-accent")}>
          {children}
        </span>
      )}
    </button>
  );
}
