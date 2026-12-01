import { useAction, useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { useRequireSignIn } from "../App";
import { cn, compact, errorMessage, img, nextEpisode, posterSrcSet, showMeta, STATUS_LABEL, timeAgo, watched, type Status } from "../lib/format";
import { useEntriesByShow } from "../lib/hooks";
import { goBack, Link } from "../lib/router";
import { Icon } from "./icons";
import { NumberTicker } from "./magicui/number-ticker";

/** The show page: rating, where to watch in Croatia, and the user's progress. `id` is the raw URL segment. */
export function ShowDetails({ id }: { id: string }) {
  const show = useQuery(api.tmdb.show, { id });
  const refresh = useAction(api.tmdb.refresh);
  const [refreshError, setRefreshError] = useState<string>();
  const showId = show?._id;

  useEffect(() => {
    if (!showId) return;
    setRefreshError(undefined);
    refresh({ id: showId }).catch((e) => setRefreshError(errorMessage(e)));
  }, [showId, refresh]);

  useEffect(() => {
    if (!show?.title) return;
    const before = document.title;
    document.title = `${show.title} · Cue`;
    return () => void (document.title = before);
  }, [show?.title]);

  if (show === undefined) return <DetailsSkeleton />;
  if (show === null) {
    return (
      <main id="main" className="mx-auto max-w-[1360px] px-4 py-20 sm:px-8">
        <p className="font-display text-2xl font-semibold tracking-[-0.02em]">This show is no longer available.</p>
        <Link to="/" className="press mt-6 inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-bg">
          Back to Discover
        </Link>
      </main>
    );
  }

  const backdrop = img(show.backdropPath, "w1280");
  const poster = posterSrcSet(show.posterPath);

  return (
    <main id="main">
      <section className="relative isolate overflow-hidden">
        {backdrop && (
          <img src={backdrop} alt="" width={1280} height={720} decoding="async" className="absolute inset-0 -z-10 size-full object-cover opacity-45" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-bg via-bg/80 to-bg/30" aria-hidden />
        <div className="mx-auto max-w-[1360px] px-4 pb-10 pt-6 sm:px-8 sm:pb-14">
          <button
            type="button"
            onClick={() => goBack()}
            className="press -ml-2 flex h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-ink-2 hover:bg-hover hover:text-ink"
          >
            <Icon name="chevronDown" size={18} className="rotate-90" />
            Back
          </button>
          <div className="mt-8 flex flex-col gap-8 sm:mt-14 sm:flex-row sm:items-end">
            {poster && (
              <img
                srcSet={poster}
                sizes="(min-width: 640px) 240px, 160px"
                src={poster.split(" ")[0]}
                alt=""
                width={342}
                height={513}
                fetchPriority="high"
                className="aspect-[2/3] w-40 shrink-0 rounded-2xl object-cover shadow-[0_24px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/10 sm:w-60"
              />
            )}
            <div className="min-w-0 max-w-3xl">
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-accent">{showMeta(show)}</p>
              <h1 className="mt-2 font-display text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance">
                {show.title}
              </h1>
              <div className="mt-5 flex items-center gap-4">
                <p className="flex items-baseline gap-1">
                  <NumberTicker key={show._id} value={show.rating} decimalPlaces={1} className="font-display text-3xl font-semibold tracking-[-0.02em]" />
                  <span className="text-sm text-ink-3">/ 10</span>
                </p>
                <p className="text-xs leading-snug text-ink-3">
                  TMDB rating
                  <br />
                  {compact(show.voteCount)} votes
                </p>
              </div>
              {show.overview && <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-2">{show.overview}</p>}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1360px] items-start gap-10 px-4 pb-20 pt-2 sm:px-8 lg:grid-cols-2 lg:gap-14">
        <Providers show={show} error={refreshError} />
        <Progress show={show} />
      </div>
    </main>
  );
}

function Providers({ show, error }: { show: Doc<"shows">; error?: string }) {
  const p = show.providers;
  return (
    <section aria-labelledby="where-title">
      <h3 id="where-title" className="eyebrow mb-2.5">
        Where to watch in Croatia
      </h3>
      {!p && !error && (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading services">
          <div className="skeleton h-14 rounded-2xl" />
          <div className="skeleton h-14 rounded-2xl" />
        </div>
      )}
      {!p && error && <p className="text-sm text-danger">{error}</p>}
      {p && p.items.length === 0 && (
        <p className="rounded-2xl border border-line bg-raised px-4 py-3 text-sm text-ink-2">
          Not available to stream, rent or buy in Croatia right now.
        </p>
      )}
      {p && p.items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {p.items.map((s) => {
            const body = (
              <>
                {s.logoPath ? (
                  <img src={img(s.logoPath, "w92")} alt="" width={36} height={36} loading="lazy" className="size-9 rounded-[10px]" />
                ) : (
                  <span className="size-9 rounded-[10px] bg-line" aria-hidden />
                )}
                <span className="flex flex-1 flex-col">
                  <span className="text-sm font-semibold">{s.name}</span>
                  <span className="text-xs text-ink-3">{s.kinds.join(" · ")}</span>
                </span>
                {p.link && (
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-accent">
                    Open <Icon name="open" size={14} />
                  </span>
                )}
              </>
            );
            const cls = "flex items-center gap-3 rounded-2xl border border-line-2 bg-raised px-3 py-2.5";
            return (
              <li key={s.id}>
                {p.link ? (
                  <a
                    href={p.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(cls, "press hover:border-line-2 hover:bg-hover")}
                    aria-label={`Open ${show.title} on ${s.name} (via JustWatch, opens in a new tab)`}
                  >
                    {body}
                  </a>
                ) : (
                  <div className={cls}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-2.5 text-[11px] text-ink-3">
        Availability from JustWatch via TMDB{show.providersFetchedAt ? ` · checked ${timeAgo(show.providersFetchedAt)}` : ""}
      </p>
    </section>
  );
}

const STATUSES: Status[] = ["want", "watching", "finished", "dropped"];

function Progress({ show }: { show: Doc<"shows"> }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const requireSignIn = useRequireSignIn();
  const lists = useQuery(api.lists.mine);
  const byShow = useEntriesByShow();
  const add = useMutation(api.lists.add);
  const update = useMutation(api.lists.update);
  const removeEntry = useMutation(api.lists.removeEntry);
  const [listId, setListId] = useState<Id<"lists">>();
  const [error, setError] = useState<string>();

  const mine = byShow.get(show._id) ?? [];
  const activeList = listId ?? mine[0]?.listId ?? lists?.[0]?._id;
  const entry = mine.find((e) => e.listId === activeList);
  const run = (p: Promise<unknown>) => {
    setError(undefined);
    p.catch((e) => setError(errorMessage(e)));
  };

  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-sunk p-4">
        <p className="text-sm text-ink-2">Sign in to add {show.title} to a list and track your progress.</p>
        <button
          type="button"
          onClick={() => requireSignIn(`Sign in to save ${show.title} and track your progress.`)}
          className="press h-12 rounded-xl bg-accent text-sm font-semibold text-bg"
        >
          Sign in to track
        </button>
      </section>
    );
  }

  const seasons = show.seasons ?? [];
  const total = seasons.reduce((a, b) => a + b, 0);
  const seen = entry ? watched(entry, seasons) : 0;
  const next = entry ? nextEpisode(entry, seasons) : null;

  return (
    <section aria-labelledby="progress-title" className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-3">
        <h3 id="progress-title" className="eyebrow">
          Your progress
        </h3>
        {lists && lists.length > 1 && (
          <label className="flex items-center gap-2 text-xs text-ink-3">
            <span className="sr-only">List</span>
            <select
              value={activeList}
              onChange={(e) => setListId(e.target.value as Id<"lists">)}
              className="h-9 max-w-44 truncate rounded-lg border border-line-2 bg-raised px-2 text-[13px] text-ink"
            >
              {lists.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                  {mine.some((e) => e.listId === l._id) ? " ✓" : ""}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {!entry ? (
        <button
          type="button"
          onClick={() => run(add({ showId: show._id, listId: activeList }))}
          className="press flex h-12 items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-bg"
        >
          <Icon name="add" size={18} />
          Add to {lists?.find((l) => l._id === activeList)?.name ?? "Watchlist"}
        </button>
      ) : (
        <>
          <div role="radiogroup" aria-label="Status" className="grid grid-cols-4 gap-1 rounded-xl border border-line bg-sunk p-1">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={entry.status === s}
                onClick={() => run(update({ entryId: entry._id, status: s }))}
                className={cn(
                  "press h-10 rounded-[9px] text-[13px] font-semibold",
                  entry.status === s ? "bg-line text-ink" : "text-ink-3 hover:text-ink",
                )}
              >
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>

          {show.type === "tv" && seasons.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <span className="text-ink-3">Season</span>
                  <select
                    value={Math.min(entry.season, seasons.length)}
                    onChange={(e) => run(update({ entryId: entry._id, season: Number(e.target.value), episode: 0 }))}
                    className="h-10 rounded-lg border border-line-2 bg-raised px-2 text-sm"
                  >
                    {seasons.map((_, i) => (
                      <option key={i} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-center gap-1" role="group" aria-label="Episode">
                  <button
                    type="button"
                    aria-label="Previous episode"
                    disabled={entry.episode <= 0}
                    onClick={() => run(update({ entryId: entry._id, episode: entry.episode - 1 }))}
                    className="press flex size-10 items-center justify-center rounded-lg border border-line-2 text-ink-2 hover:text-ink disabled:opacity-40"
                  >
                    <Icon name="minus" size={18} />
                  </button>
                  <output className="min-w-20 text-center text-sm font-semibold" aria-live="polite">
                    Ep {entry.episode} / {seasons[entry.season - 1] ?? "?"}
                  </output>
                  <button
                    type="button"
                    aria-label="Next episode"
                    disabled={!next}
                    onClick={() =>
                      next &&
                      run(update({ entryId: entry._id, ...next, ...(entry.status === "want" ? { status: "watching" as const } : {}) }))
                    }
                    className="press flex size-10 items-center justify-center rounded-lg border border-line-2 text-ink-2 hover:text-ink disabled:opacity-40"
                  >
                    <Icon name="add" size={18} />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
                  role="progressbar"
                  aria-label="Episodes watched"
                  aria-valuemin={0}
                  aria-valuemax={total}
                  aria-valuenow={seen}
                >
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-300", seen === total ? "bg-done" : "bg-accent")}
                    style={{ width: `${total ? (seen / total) * 100 : 0}%` }}
                  />
                </div>
                <span className="whitespace-nowrap text-xs text-ink-3">
                  {seen} of {total} episodes
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <span className="text-ink-3">Your rating</span>
              <select
                value={entry.rating ?? ""}
                onChange={(e) => run(update({ entryId: entry._id, rating: e.target.value ? Number(e.target.value) : null }))}
                className="h-10 rounded-lg border border-line-2 bg-raised px-2 text-sm"
              >
                <option value="">—</option>
                {Array.from({ length: 10 }, (_, i) => 10 - i).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => run(removeEntry({ entryId: entry._id }))}
              className="press flex h-10 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-3 hover:bg-hover hover:text-danger"
            >
              <Icon name="trash" size={16} />
              Remove
            </button>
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

function DetailsSkeleton() {
  return (
    <main id="main" aria-busy="true" aria-label="Loading show" className="mx-auto flex max-w-[1360px] flex-col gap-8 px-4 pb-20 pt-[4.75rem] sm:flex-row sm:items-end sm:px-8 sm:pt-[7.25rem]">
      <div className="skeleton aspect-[2/3] w-40 shrink-0 rounded-2xl sm:w-60" />
      <div className="flex flex-1 flex-col gap-4">
        <div className="skeleton h-12 w-2/3 rounded-lg" />
        <div className="skeleton h-8 w-32 rounded-lg" />
        <div className="skeleton h-20 max-w-2xl rounded-lg" />
      </div>
    </main>
  );
}
