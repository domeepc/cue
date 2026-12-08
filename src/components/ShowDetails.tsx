import { useAction, useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { useEnsureUser } from "../App";
import { LiquidGlass } from "./LiquidGlass";
import { toast } from "./Toast";
import {
  cn,
  errorMessage,
  formatDate,
  img,
  localToday,
  nextEpisode,
  posterSrcSet,
  releaseNote,
  scoreColor,
  showMeta,
  STATUS_LABEL,
  timeAgo,
  type Status,
} from "../lib/format";
import { episodesWatched } from "../../convex/tmdbMap";
import { useEntriesByShow } from "../lib/hooks";
import { providerLink } from "../lib/providers";
import { regionName, useRegion } from "../lib/region";
import { goBack, Link, navigate } from "../lib/router";
import { RegionPicker } from "./Header";
import { Dropdown } from "./Dropdown";
import { MorphCheck } from "./MorphCheck";
import { ScoreRing } from "./PosterCard";
import { SlidingPill } from "./SlidingPill";
import { Icon } from "./icons";
import { RatingDial, Reviews } from "./Ratings";

/** The show page: rating, where to watch in the viewer's country, and the user's progress. `id` is the raw URL segment. */
export function ShowDetails({ id }: { id: string }) {
  const show = useQuery(api.tmdb.show, { id });
  const refresh = useAction(api.tmdb.refresh);
  const [refreshError, setRefreshError] = useState<string>();
  const [listId, setListId] = useState<Id<"lists">>(); // picked in the header, used by "Your progress"
  const showId = show?._id;

  const [attempt, setAttempt] = useState(0); // bumped by "Try again"
  useEffect(() => {
    if (!showId) return;
    setRefreshError(undefined);
    refresh({ id: showId }).catch((e) => setRefreshError(errorMessage(e)));
  }, [showId, refresh, attempt]);

  useEffect(() => {
    if (!show?.title) return;
    const before = document.title;
    document.title = `${show.title} · Cue`;
    return () => void (document.title = before);
  }, [show?.title]);

  if (show === undefined) return <DetailsSkeleton />;
  if (show === null) {
    return (
      <main id="main" className="mx-auto max-w-[1360px] gutter py-20">
        <p className="font-display text-2xl font-semibold tracking-[-0.02em]">This show is no longer available.</p>
        <Link to="/" className="press mt-6 inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-bg">
          Back to Discover
        </Link>
      </main>
    );
  }

  const backdrop = img(show.backdropPath, "w1280");
  const poster = posterSrcSet(show.posterPath);
  const release = releaseNote(show, localToday());

  return (
    <main id="main">
      <section className="relative isolate overflow-hidden">
        {/* Phones: the artwork covers the whole header (object-fit: cover), pinned to its top so that part is always
            visible, and a gradient takes it down to the page colour behind the text. No poster. */}
        {(backdrop || poster) && (
          <>
            <img
              src={backdrop ?? img(show.posterPath, "w780")}
              alt=""
              width={1280}
              height={720}
              fetchPriority="high"
              crossOrigin="anonymous" // lets LiquidGlass read it
              data-glass-scene="cover"
              // A fixed height, not the header's: adding a show changes the controls below, and the image must not rescale.
              className="absolute inset-x-0 top-0 -z-10 h-[calc(52vw+18rem)] w-full object-cover object-top sm:hidden"
            />
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 -z-10 h-[calc(52vw+18rem)] bg-[linear-gradient(to_bottom,transparent_0%,transparent_28%,color-mix(in_srgb,var(--color-bg)_70%,transparent)_55%,var(--color-bg)_100%)] sm:hidden"
            />
          </>
        )}
        {/* Wider screens: the artwork dimmed behind the poster and text. */}
        {backdrop && (
          <img src={backdrop} alt="" width={1280} height={720} decoding="async" crossOrigin="anonymous" data-glass-scene="dim" className="absolute inset-0 -z-10 hidden size-full object-cover opacity-45 sm:block" />
        )}
        <div className="absolute inset-0 -z-10 hidden bg-gradient-to-t from-bg via-bg/80 to-bg/30 sm:block" aria-hidden />
        <div className={cn("relative mx-auto max-w-[1360px] gutter pb-10 pt-6 sm:pb-14", (backdrop || poster) && "max-sm:pt-[52vw]")}>
          <button
            type="button"
            onClick={() => goBack()}
            // Frosted pill over the backdrop. Concentric: the 28px circle (14px radius) + 6px padding = the 40px pill's 20px radius.
            // Phones: on the artwork's top-left corner, above the clear part of the image.
            className={cn(
              // frosted-accent for its amber edge and glow; the dark fill keeps it secondary to the amber "Add to" button.
              "press group relative isolate flex h-10 items-center gap-2 frosted-accent bg-[rgb(12_12_16/0.6)] rounded-full py-1.5 pl-1.5 pr-4 text-sm font-medium text-ink transition-colors hover:bg-black/75",
              (backdrop || poster) && "max-sm:absolute max-sm:left-4 max-sm:top-3 max-sm:z-10",
            )}
          >
            <LiquidGlass />
            <span className="flex size-7 items-center justify-center rounded-full bg-white/10 transition-colors duration-200 group-hover:bg-white group-hover:text-bg">
              <Icon name="chevronDown" size={16} className="rotate-90 transition-transform duration-200 group-hover:-translate-x-0.5" />
            </span>
            Back
          </button>
          <div className="flex flex-col gap-8 sm:mt-14 sm:flex-row sm:items-end">
            {poster && (
              <img
                srcSet={poster}
                sizes="(min-width: 640px) 240px, 160px"
                src={poster.split(" ")[0]}
                alt=""
                width={342}
                height={513}
                fetchPriority="high"
                className="hidden aspect-[2/3] w-60 shrink-0 rounded-2xl object-cover shadow-[0_24px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/10 sm:block"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[0.8125rem] font-semibold uppercase tracking-[0.08em] text-accent">{showMeta(show)}</p>
              {/* Title left, list actions at the far right of the same row, centred with it. */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <h1 className="min-w-0 max-w-3xl font-display text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance">
                  {show.title}
                </h1>
                <ListActions show={show} listId={listId} onPick={setListId} />
              </div>
              <RatingDial show={show} />
              {release && <p className="mt-4 text-sm font-medium text-ink-2">{release}</p>}
              {show.overview && <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-2">{show.overview}</p>}
              {show.credits && (show.credits.makers.length > 0 || show.credits.studio) && (
                <p className="mt-3 max-w-2xl text-sm text-ink-3">
                  {show.credits.makers.length > 0 && (
                    <>
                      {show.type === "movie" ? "Directed by" : "Created by"} <span className="font-medium text-ink-2">{show.credits.makers.join(", ")}</span>
                    </>
                  )}
                  {show.credits.makers.length > 0 && show.credits.studio && " · "}
                  {show.credits.studio && <span className="font-medium text-ink-2">{show.credits.studio}</span>}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1360px] items-start gap-10 gutter pb-20 pt-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-14">
        <Providers show={show} error={refreshError} onRetry={() => setAttempt((n) => n + 1)} />
        <Progress show={show} listId={listId} />
      </div>

      {show.type === "tv" && !!show.seasons?.length && <Episodes show={show} listId={listId} />}

      <Reviews show={show} />
    </main>
  );
}

/** An error line with a way to recover from it. */
function RetryError({ error, onRetry, className }: { error: string; onRetry: () => void; className?: string }) {
  return (
    <p role="alert" className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-danger", className)}>
      {error}
      <button type="button" onClick={onRetry} className="font-semibold text-ink underline underline-offset-2 hover:text-accent">
        Try again
      </button>
    </p>
  );
}

function Providers({ show, error, onRetry }: { show: Doc<"shows">; error?: string; onRetry: () => void }) {
  const region = useRegion();
  const country = regionName(region);
  // Once details are fetched, a country TMDB lists nothing for simply has no services.
  const p = useQuery(api.tmdb.providers, { id: show._id, region }) ?? undefined; // null: not fetched yet
  return (
    <section aria-labelledby="where-title">
      <h2 id="where-title" className="eyebrow mb-2.5">
        Where to watch in {country}
      </h2>
      {!p && !error && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-busy="true" aria-label="Loading services">
          <div className="skeleton col-span-2 h-[82px] rounded-[22px] sm:col-span-3" />
          <div className="skeleton h-[124px] rounded-[22px]" />
          <div className="skeleton h-[124px] rounded-[22px]" />
          <div className="skeleton hidden h-[124px] rounded-[22px] sm:block" />
        </div>
      )}
      {!p && error && <RetryError error={error} onRetry={onRetry} />}
      {p && p.items.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-raised px-4 py-3 text-sm text-ink-2">
          <p>Not available to stream, rent or buy in {country} right now.</p>
          <RegionPicker />
        </div>
      )}
      {p && p.items.length > 0 && (
        // Bento: the first service (TMDB lists streaming before rent/buy) gets a wide tile, the rest share the grid.
        // Concentric corners, inner radius + padding = outer radius: logos 9px + 12px padding + 1px border = 22px tiles.
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {p.items.map((s, i) => {
            const link = providerLink(s.name, show.title, p.link);
            const featured = i === 0;
            const logo = (size: string) =>
              s.logoPath ? (
                <img src={img(s.logoPath, "w92")} alt="" width={56} height={56} loading="lazy" className={cn(size, "shrink-0 rounded-[9px]")} />
              ) : (
                <span className={cn(size, "shrink-0 rounded-[9px] bg-line")} aria-hidden />
              );
            const arrow = link && (
              <span className="flex items-center gap-1 text-[0.8125rem] font-semibold text-accent">
                {featured && (link.direct ? `Open ${s.name}` : "See options")}
                <Icon name="open" size={14} className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            );
            const body = featured ? (
              <>
                {logo("size-14")}
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="break-words text-base font-semibold">{s.name}</span>
                  <span className="text-xs text-ink-3">{s.kinds.join(" · ")}</span>
                </span>
                <span className="hidden sm:block">{arrow}</span>
              </>
            ) : (
              <>
                <span className="flex items-start justify-between gap-2">
                  {logo("size-10")}
                  {arrow}
                </span>
                <span className="mt-auto flex min-w-0 flex-col gap-0.5 pt-4">
                  <span className="break-words text-sm font-semibold">{s.name}</span>
                  <span className="break-words text-xs text-ink-3">{s.kinds.join(" · ")}</span>
                </span>
              </>
            );
            const cls = cn(
              "group flex h-full rounded-[22px] border border-line bg-raised p-3",
              featured ? "items-center gap-4" : "min-h-[124px] flex-col",
            );
            return (
              <li key={s.id} className={cn(featured && "col-span-2 sm:col-span-3")}>
                {link ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(cls, "press hover:border-line-2 hover:bg-hover")}
                  >
                    {body}
                    <span className="sr-only">{link.direct ? " (opens in a new tab)" : " (opens JustWatch in a new tab)"}</span>
                  </a>
                ) : (
                  <div className={cls}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-2.5 text-xs text-ink-3">
        Availability from JustWatch via TMDB{show.providersFetchedAt ? ` · checked ${timeAgo(show.providersFetchedAt)}` : ""}
        {p?.link && p.items.length > 0 && (
          <>
            {" · "}
            <a href={p.link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
              all options and prices
            </a>
          </>
        )}
      </p>
    </section>
  );
}

const RATING_OPTIONS = [["", "Rate it"], ...Array.from({ length: 10 }, (_, i) => [10 - i, `${10 - i} / 10`] as const)] as const;

const STATUSES: Status[] = ["want", "watching", "finished", "dropped"];

/** Which list this show is being tracked in (the picked one, else the first that has it, else the first list). */
function useListEntry(show: Doc<"shows">, listId?: Id<"lists">) {
  const lists = useQuery(api.lists.mine);
  const mine = useEntriesByShow().get(show._id) ?? [];
  const activeList = listId ?? mine[0]?.listId ?? lists?.[0]?._id;
  return { lists, mine, activeList, entry: mine.find((e) => e.listId === activeList) };
}

/** Next to the title: "Add to Watchlist" until the show is on the picked list, and the list picker when there are several. */
function ListActions({ show, listId, onPick }: { show: Doc<"shows">; listId?: Id<"lists">; onPick: (id: Id<"lists">) => void }) {
  const { isLoading } = useConvexAuth();
  const ensureUser = useEnsureUser();
  const add = useMutation(api.lists.add);
  const removeEntry = useMutation(api.lists.removeEntry);
  const restore = useMutation(api.lists.restore);
  const { lists, mine, activeList, entry } = useListEntry(show, listId);
  const [error, setError] = useState<string>();
  if (isLoading) return null;
  const listName = lists?.find((l) => l._id === activeList)?.name ?? "Watchlist";

  return (
    <div className="flex shrink-0 flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          // No account needed: an anonymous one is made on first use.
          onClick={() => {
            setError(undefined);
            (entry
              ? removeEntry({ entryId: entry._id }).then((entries) => toast(`Removed from ${listName}`, () => restore({ entries })))
              : ensureUser().then(() => add({ showId: show._id, listId: activeList }))).catch((e) =>
              setError(errorMessage(e)),
            );
          }}
          className={cn(
            "press relative isolate inline-flex h-10 items-center gap-2 rounded-full pl-3 pr-4 text-sm font-semibold",
            entry ? "frosted-danger text-danger hover:bg-danger/25" : "frosted-accent text-accent hover:bg-accent/25",
          )}
        >
          <LiquidGlass />
          <Icon name={entry ? "minus" : "add"} size={18} />
          {entry ? "Remove from" : "Add to"} {listName}
        </button>
        {lists && lists.length > 1 && (
          <Dropdown
            label="List"
            value={activeList ?? ""}
            onChange={(v) => v && onPick(v as Id<"lists">)}
            options={lists.map((l) => [l._id, `${l.name}${mine.some((e) => e.listId === l._id) ? " ✓" : ""}`] as const)}
            highlight={false}
            glass
          />
        )}
        <SharedListPicker show={show} onError={setError} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Lists friends shared for editing: pick one to add the show to it, or to open it when the show is already there (✓). */
function SharedListPicker({ show, onError }: { show: Doc<"shows">; onError: (message?: string) => void }) {
  const lists = useQuery(api.shared.editable, { showId: show._id });
  const addShow = useMutation(api.shared.addShow);
  if (!lists?.length) return null;
  return (
    <Dropdown
      label="Add to shared list"
      value=""
      text="Shared list"
      onChange={(token) => {
        const list = lists.find((l) => l.token === token);
        if (!list) return;
        onError(undefined);
        if (list.has) navigate(`/l/${list.token}`);
        else addShow({ token: list.token, showId: show._id }).catch((e) => onError(errorMessage(e)));
      }}
      options={[["", "Add to shared list"], ...lists.map((l) => [l.token, `${l.name} · ${l.owner}${l.has ? " ✓" : ""}`] as const)]}
      icon={(v) => (v ? <Icon name="group" size={14} className="text-ink-3" /> : null)}
      highlight={false}
      glass
    />
  );
}

function Progress({ show, listId }: { show: Doc<"shows">; listId?: Id<"lists"> }) {
  const { isLoading } = useConvexAuth();
  const ensureUser = useEnsureUser();
  const add = useMutation(api.lists.add);
  const update = useMutation(api.lists.update);
  const { lists, entry, activeList } = useListEntry(show, listId);
  const [error, setError] = useState<string>();
  const run = (p: Promise<unknown>) => {
    setError(undefined);
    p.catch((e) => setError(errorMessage(e)));
  };

  if (isLoading) return null;

  const seasons = show.seasons ?? [];
  const total = seasons.reduce((a, b) => a + b, 0);
  const seen = entry ? episodesWatched(entry, seasons) : 0;
  const next = entry ? nextEpisode(entry, seasons) : null;

  return (
    <section aria-labelledby="progress-title" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="progress-title" className="eyebrow">
          Your progress
        </h2>
      </div>

      {!entry ? (
        <div className="flex flex-col items-start gap-4 rounded-[22px] border border-dashed border-line-2 px-5 py-6 text-sm text-ink-3">
          <p>Add it to a list to track episodes, rate it and set its status.</p>
          <button
            type="button"
            onClick={() => run(ensureUser().then(() => add({ showId: show._id, listId: activeList })))}
            // Secondary: the amber "Add to" next to the title is this view's primary action.
            className="press inline-flex h-10 items-center gap-2 rounded-full border border-transparent pl-3 pr-4 text-sm font-semibold text-ink-2 ring-1 ring-inset ring-line-2 hover:bg-hover hover:text-ink"
          >
            <Icon name="add" size={18} />
            Add to {lists?.find((l) => l._id === activeList)?.name ?? "Watchlist"}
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
                    {!next ? "All caught up" : seen === 0 ? "Start watching" : "Up next"}
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em]">
                    {next ? `Season ${next.season} · Episode ${next.episode}` : "Every episode watched"}
                  </p>
                </div>
                {next && (
                  // Two ways to log it: the next episode, or the whole series at once.
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => run(update({ entryId: entry._id, ...next, ...(entry.status === "want" ? { status: "watching" as const } : {}) }))}
                      className="press flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[11px] bg-accent px-4 text-[0.9375rem] font-semibold text-bg hover:brightness-110"
                    >
                      <Icon name="check" size={18} />
                      Mark S{next.season} E{next.episode} watched
                    </button>
                    <button
                      type="button"
                      onClick={() => run(update({ entryId: entry._id, status: "finished" }))}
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
                  <span className="text-xs font-medium text-ink-3">Jump to</span>
                  <div className="flex items-center gap-2">
                    <Dropdown
                      label="Season"
                      value={String(Math.min(entry.season, seasons.length))}
                      onChange={(v) => {
                        if (!v) return;
                        const before = { entryId: entry._id, season: entry.season, episode: entry.episode, status: entry.status };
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
                onClick={() => run(update({ entryId: entry._id, status: st }))}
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

/**
 * A season's episodes, after the HBO Max / Disney+ / Paramount+ pattern (Mobbin): a season picker, then rows with a
 * 16:9 still, "N. Title", length and air date, a two-line synopsis, and the watched state on the right. Tapping the
 * check marks everything up to that episode watched, as Disney+ does.
 */
function Episodes({ show, listId }: { show: Doc<"shows">; listId?: Id<"lists"> }) {
  const seasons = show.seasons ?? [];
  const { entry } = useListEntry(show, listId);
  const update = useMutation(api.lists.update);
  const loadSeason = useAction(api.tmdb.loadSeason);
  const [picked, setPicked] = useState<number>();
  // Open on the season you're in (or the one after it once it's done), else the first.
  const current = entry ? Math.min(nextEpisode(entry, seasons)?.season ?? entry.season, seasons.length) : 1;
  // When your place moves to another season (e.g. "Jump to"), follow it, dropping any season picked here before.
  const [followed, setFollowed] = useState(current);
  if (followed !== current) {
    setFollowed(current);
    setPicked(undefined);
  }
  const season = Math.min(picked ?? current, seasons.length);
  const data = useQuery(api.tmdb.season, { id: show._id, season });
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"

  useEffect(() => {
    setError(undefined);
    loadSeason({ id: show._id, season }).catch((e) => setError(errorMessage(e)));
  }, [show._id, season, loadSeason, attempt]);

  const today = new Date().toISOString().slice(0, 10);
  const isWatched = (n: number) =>
    !!entry && (entry.status === "finished" || season < entry.season || (season === entry.season && n <= entry.episode));
  const mark = (n: number, done: boolean) => {
    if (!entry) return;
    // Ticking watches up to this episode; un-ticking a watched one un-watches it and everything after it.
    const place = { season, episode: done ? n - 1 : n };
    const last = !done && season === seasons.length && place.episode >= seasons[seasons.length - 1];
    const before = { entryId: entry._id, season: entry.season, episode: entry.episode, status: entry.status };
    setError(undefined);
    update({ entryId: entry._id, ...place, status: last ? "finished" : "watching" })
      // Un-ticking also un-watches every later episode, so it gets an undo.
      .then(() => done && toast(`Unmarked S${season} E${n} and later`, () => update(before)))
      .catch((e) => setError(errorMessage(e)));
  };

  return (
    <section aria-labelledby="episodes-title" className="mx-auto max-w-[1360px] gutter pb-16">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="episodes-title" className="eyebrow">
          Episodes
        </h2>
        <div className="flex items-center gap-3">
          <span className="text-xs text-ink-3">
            {seasons[season - 1]} {seasons[season - 1] === 1 ? "episode" : "episodes"}
          </span>
          <Dropdown
            label="Season"
            value={String(season)}
            onChange={(v) => v && setPicked(Number(v))}
            options={seasons.map((_, i) => [i + 1, `Season ${i + 1}`] as const)}
            highlight={false}
          />
        </div>
      </div>
      {error && <RetryError error={error} onRetry={() => setAttempt((n) => n + 1)} className="mb-3" />}
      {!data ? (
        !error && (
          <div className="flex flex-col gap-2.5" aria-busy="true" aria-label="Loading episodes">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="skeleton h-[104px] rounded-[22px]" />
            ))}
          </div>
        )
      ) : (
        <ol className="grid gap-2.5 lg:grid-cols-2">
          {data.episodes.map((ep) => {
            const done = isWatched(ep.n);
            const upcoming = !!ep.airDate && ep.airDate > today;
            const meta = [ep.runtime && `${ep.runtime} min`, ep.airDate && (upcoming ? `Airs ${formatDate(ep.airDate)}` : formatDate(ep.airDate))]
              .filter(Boolean)
              .join(" · ");
            return (
              // Concentric corners, inner radius + padding = outer radius: still 11px + 10px padding + 1px border = 22px.
              <li key={ep.n} className="flex flex-col gap-2.5 rounded-[22px] border border-line bg-surface p-2.5">
                <div className="flex items-center gap-3">
                  {ep.stillPath ? (
                    <img
                      src={img(ep.stillPath, "w342")}
                      alt=""
                      width={342}
                      height={192}
                      loading="lazy"
                      decoding="async"
                      className={cn("aspect-video w-32 shrink-0 rounded-[11px] object-cover outline outline-1 -outline-offset-1 outline-white/10 sm:w-40", upcoming && "opacity-50")}
                    />
                  ) : (
                    <span className="flex aspect-video w-32 shrink-0 items-center justify-center rounded-[11px] bg-raised text-xs text-ink-3 sm:w-40" aria-hidden>
                      E{ep.n}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-[0.9375rem] font-semibold leading-snug">
                      {ep.n}. {ep.name}
                    </p>
                    {(meta || ep.rating) && (
                      <p className={cn("mt-1 flex flex-wrap items-center gap-x-1.5 text-xs", upcoming ? "text-accent" : "text-ink-3")}>
                        {ep.rating && (
                          <span className="flex items-center gap-1 font-semibold tabular-nums" style={{ color: scoreColor(ep.rating) }}>
                            <ScoreRing rating={ep.rating} />
                            <span className="sr-only">Rated </span>
                            {ep.rating.toFixed(1)}
                          </span>
                        )}
                        {ep.rating && meta && <span aria-hidden>·</span>}
                        {meta}
                      </p>
                    )}
                  </div>
                  {entry && !upcoming && (
                    <EpisodeCheck done={done} onClick={() => mark(ep.n, done)} label={`season ${season}, episode ${ep.n}, ${ep.name}`} />
                  )}
                </div>
                {ep.overview && <Overview text={ep.overview} />}
              </li>
            );
          })}
        </ol>
      )}
      {data && data.episodes.length === 0 && <p className="text-sm text-ink-3">TMDB has no episode details for this season yet.</p>}
    </section>
  );
}

// Clamped to two lines; tap to read the rest.
function Overview({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="block w-full px-0.5 text-start">
      <span className={cn("block text-[0.8125rem] leading-relaxed text-ink-2", !open && "line-clamp-2")}>{text}</span>
    </button>
  );
}

/** An episode's tick. Once watched, hovering turns the check into a red X: clicking un-watches from here on. */
function EpisodeCheck({ done, onClick, label }: { done: boolean; onClick: () => void; label: string }) {
  const [hover, setHover] = useState(false);
  const undo = done && hover;
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      aria-label={`${done ? "Unmark this and later episodes" : "Mark watched up to here"}: ${label}`}
      title={done ? "Unmark from here on" : "Mark watched up to here"}
      className={cn(
        "press flex size-11 shrink-0 items-center justify-center rounded-full border border-transparent transition-colors",
        undo ? "bg-danger/15 text-danger" : done ? "bg-done/15 text-done" : "text-ink-3 ring-1 ring-inset ring-line-2 hover:bg-accent hover:text-bg hover:ring-accent",
      )}
    >
      <MorphCheck undo={undo} size={20} />
    </button>
  );
}


function DetailsSkeleton() {
  return (
    <main id="main" aria-busy="true" aria-label="Loading show" className="mx-auto flex max-w-[1360px] flex-col gap-8 gutter pb-20 pt-[4.75rem] sm:flex-row sm:items-end sm:pt-[7.25rem]">
      <div className="skeleton aspect-[2/3] w-40 shrink-0 rounded-2xl sm:w-60" />
      <div className="flex flex-1 flex-col gap-4">
        <div className="skeleton h-12 w-2/3 rounded-lg" />
        <div className="skeleton h-8 w-32 rounded-lg" />
        <div className="skeleton h-20 max-w-2xl rounded-lg" />
      </div>
    </main>
  );
}
