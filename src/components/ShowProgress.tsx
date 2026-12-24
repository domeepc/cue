import { useConvexAuth, useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { useEnsureUser } from "../lib/session";
import { toast } from "./Toast";
import { cn, errorMessage, formatDate, localToday, nextEpisode, placeOf, STATUS_LABEL, type Status, unaired } from "../lib/format";
import { episodesWatched } from "../../convex/tmdbMap";
import { useListEntry, useUpdateEntry } from "../lib/hooks";
import { Dropdown } from "./Dropdown";
import { SlidingPill } from "./SlidingPill";
import { Icon } from "./icons";

const RATING_OPTIONS = [["", "Rate it"], ...Array.from({ length: 10 }, (_, i) => [10 - i, `${10 - i} / 10`] as const)] as const;

const STATUSES: Status[] = ["want", "watching", "finished", "dropped"];

export function Progress({ show, listId }: { show: Doc<"shows">; listId?: Id<"lists"> }) {
  const { isLoading } = useConvexAuth();
  const ensureUser = useEnsureUser();
  const add = useMutation(api.lists.add);
  const update = useUpdateEntry();
  const { lists, entry, activeList } = useListEntry(show, listId);
  const [error, setError] = useState<string>();
  const run = (p: Promise<unknown>) => {
    setError(undefined);
    p.catch((e) => setError(errorMessage(e)));
  };

  // "Finished" and "Want" also move your place (to the end, to the start), so those get an undo.
  const setStatus = (status: Status) => {
    if (!entry || entry.status === status) return;
    const before = placeOf(entry);
    run(
      update({ entryId: entry._id, status }).then(() => {
        if (status === "finished" || status === "want") toast(`${show.title} moved to ${STATUS_LABEL[status]}`, () => update(before));
      }),
    );
  };

  if (isLoading) return null;

  const seasons = show.seasons ?? [];
  const total = seasons.reduce((a, b) => a + b, 0);
  const seen = entry ? episodesWatched(entry, seasons) : 0;
  const next = entry && entry.status !== "finished" ? nextEpisode(entry, seasons) : null;
  const airs = next && unaired(next, show, localToday());

  return (
    <section aria-labelledby="progress-title" className="flex flex-col gap-3.5">
      <h2 id="progress-title" className="section-title">
        Your progress
      </h2>

      {!entry ? (
        <div className="flex flex-col items-start gap-4 rounded-[22px] border border-dashed border-line-2 px-5 py-6 text-sm text-ink-3">
          <p>Add it to a list to track episodes, rate it and set its status.</p>
          <button
            type="button"
            onClick={() => run(ensureUser().then(() => add({ showId: show._id, listId: activeList })))}
            // Secondary: the amber "Add to" next to the title is this view's primary action.
            className="press inline-flex h-10 max-w-full items-center gap-2 rounded-full border border-transparent pl-3 pr-4 text-sm font-semibold text-ink-2 ring-1 ring-inset ring-line-2 hover:bg-hover hover:text-ink"
          >
            <Icon name="add" size={18} className="shrink-0" />
            <span className="truncate">Add to {lists?.find((l) => l._id === activeList)?.name ?? "Watchlist"}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Hero card, after Hulu/Netflix's "Resume episode": what's next, one big action, the bar and what's left.
              Concentric corners, inner radius + padding = outer radius: 11px + 12px + 1px border = 24px. */}
          <div className="flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-3">
            {show.type === "tv" && seasons.length > 0 ? (
              <>
                <div className="px-1 pt-1">
                  <p className={cn("text-xs font-semibold uppercase tracking-[0.08em]", next ? "text-accent" : "text-done")}>
                    {!next ? "All caught up" : airs ? `Airs ${formatDate(airs.airDate)}` : seen === 0 ? "Start watching" : "Up next"}
                  </p>
                  <p className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">
                    {next ? `Season ${next.season} · Episode ${next.episode}` : seen < total ? "Every episode so far watched" : "Every episode watched"}
                  </p>
                </div>
                {next && !airs && (
                  // Two ways to log it: the next episode, or the whole series at once.
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => run(update({ entryId: entry._id, ...next }))}
                      className="press flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[11px] bg-accent px-4 text-[0.9375rem] font-semibold text-bg hover:brightness-110"
                    >
                      <Icon name="check" size={18} />
                      Mark S{next.season} E{next.episode} watched
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus("finished")}
                      className="press flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[11px] border border-transparent px-4 text-sm font-semibold text-ink-2 ring-1 ring-inset ring-line-2 hover:bg-hover hover:text-ink"
                    >
                      <Icon name="tv" size={18} />
                      Mark series as watched
                    </button>
                  </div>
                )}
                <div className="px-1">
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-line"
                    role="progressbar"
                    aria-label="Episodes watched"
                    aria-valuemin={0}
                    aria-valuemax={total}
                    aria-valuenow={seen}
                  >
                    <div
                      className={cn("h-full origin-left rounded-full transition-transform duration-500 ease-out", seen === total ? "bg-done" : "bg-accent")}
                      style={{ transform: `scaleX(${total ? seen / total : 0})` }}
                    />
                  </div>
                  <p className="mt-2 flex justify-between text-xs text-ink-3">
                    <span className="tabular-nums">
                      {seen} of {total} watched
                    </span>
                    <span className="font-semibold uppercase tracking-[0.06em]">{total - seen > 0 ? `${total - seen} to go` : "Done"}</span>
                  </p>
                </div>
                {/* Correcting your place: secondary, so smaller and below a divider. */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-1 pt-3">
                  <span className="text-xs font-medium text-ink-3">Set my place</span>
                  <div className="flex items-center gap-2">
                    <Dropdown
                      label="Season"
                      value={String(Math.min(entry.season, seasons.length))}
                      onChange={(v) => {
                        if (!v) return;
                        const before = placeOf(entry);
                        run(update({ entryId: entry._id, season: Number(v), episode: 0 }).then(() => toast(`Moved to the start of season ${v}`, () => update(before))));
                      }}
                      options={seasons.map((_, i) => [i + 1, `Season ${i + 1}`] as const)}
                      highlight={false}
                    />
                  </div>
                </div>
              </>
            ) : entry.status === "finished" ? (
              <p className="flex h-12 items-center justify-center gap-2 rounded-[11px] bg-done/15 text-[0.9375rem] font-semibold text-done">
                <Icon name="check" size={18} />
                Watched
              </p>
            ) : (
              <button
                type="button"
                onClick={() => run(update({ entryId: entry._id, status: "finished" }))}
                className="press flex h-12 items-center justify-center gap-2 rounded-[11px] bg-accent text-[0.9375rem] font-semibold text-bg hover:brightness-110"
              >
                <Icon name="check" size={18} />
                Mark as watched
              </button>
            )}
          </div>

          <div role="group" aria-label="Status" className="relative grid grid-cols-4 gap-1 rounded-full border border-line bg-sunk p-1">
            <SlidingPill active={entry.status} className="rounded-full border border-transparent bg-line ring-1 ring-inset ring-accent/25 shadow-[0_0_14px_color-mix(in_srgb,var(--color-accent)_12%,transparent)]" />
            {STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={entry.status === st}
                data-active={entry.status === st}
                onClick={() => setStatus(st)}
                className={cn("press relative h-9 rounded-full text-[0.8125rem] font-semibold transition-colors duration-300", entry.status === st ? "text-ink" : "text-ink-3 hover:text-ink")}
              >
                {STATUS_LABEL[st]}
              </button>
            ))}
          </div>

          <div className="flex items-center">
            <Dropdown
              label="Your rating"
              value={String(entry.rating ?? "")}
              onChange={(v) => run(update({ entryId: entry._id, rating: v ? Number(v) : null }))}
              options={RATING_OPTIONS}
              icon={(v) => <Icon name="star" size={14} className={v ? "text-accent" : "text-ink-3"} />}
            />
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
