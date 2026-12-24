import { useAction, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { toast } from "./Toast";
import { cn, errorMessage, formatDate, img, localToday, nextEpisode, placeOf, scoreColor } from "../lib/format";
import { useListEntry, useUpdateEntry } from "../lib/hooks";
import { Dialog } from "./Dialog";
import { Dropdown } from "./Dropdown";
import { MorphCheck } from "./MorphCheck";
import { ScoreRing } from "./PosterCard";
import { RetryError } from "./ShowProviders";

/**
 * A season's episodes, after the HBO Max / Disney+ / Paramount+ pattern (Mobbin): a season picker, then rows with a
 * 16:9 still, "N. Title", length and air date, a two-line synopsis, and the watched state on the right. Tapping the
 * check marks everything up to that episode watched, as Disney+ does.
 */
export function Episodes({ show, listId }: { show: Doc<"shows">; listId?: Id<"lists"> }) {
  const seasons = show.seasons ?? [];
  const { entry } = useListEntry(show, listId);
  const update = useUpdateEntry();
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
  const [reading, setReading] = useState<{ title: string; text: string }>();
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"

  useEffect(() => {
    setError(undefined);
    loadSeason({ id: show._id, season }).catch((e) => setError(errorMessage(e)));
  }, [show._id, show.episodeGroup, season, loadSeason, attempt]); // a new grouping renumbers the seasons and drops the cached ones

  const today = localToday();
  const isWatched = (n: number) =>
    !!entry && (entry.status === "finished" || season < entry.season || (season === entry.season && n <= entry.episode));
  const mark = (n: number, done: boolean) => {
    if (!entry) return;
    // Ticking watches up to this episode; un-ticking a watched one un-watches it and everything after it.
    const place = { season, episode: done ? n - 1 : n };
    const last = !done && season === seasons.length && place.episode >= seasons[seasons.length - 1];
    const before = placeOf(entry);
    setError(undefined);
    update({ entryId: entry._id, ...place, status: last ? "finished" : "watching" })
      // Un-ticking also un-watches every later episode, so it gets an undo.
      .then(() => done && toast(`Unmarked S${season} E${n} and later`, () => update(before)))
      .catch((e) => setError(errorMessage(e)));
  };

  return (
    <section aria-labelledby="episodes-title" className="mx-auto max-w-[1360px] gutter pb-16">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="episodes-title" className="section-title">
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
            const title = `${ep.n}. ${ep.name}`;
            const done = isWatched(ep.n);
            const upcoming = !!ep.airDate && ep.airDate > today;
            const meta = [ep.runtime && `${ep.runtime} min`, ep.airDate && (upcoming ? `Airs ${formatDate(ep.airDate)}` : formatDate(ep.airDate))]
              .filter(Boolean)
              .join(" · ");
            return (
              // Concentric corners, inner radius + padding = outer radius: still 7px + 14px padding + 1px border = 22px.
              <li key={ep.n} className="flex flex-col gap-3 rounded-[22px] border border-line bg-surface p-3.5 [contain-intrinsic-block-size:auto_160px] [content-visibility:auto]">
                <div className="flex items-center gap-3">
                  {ep.stillPath ? (
                    <img
                      src={img(ep.stillPath, "w342")}
                      alt=""
                      width={342}
                      height={192}
                      loading="lazy"
                      decoding="async"
                      className={cn("aspect-video w-24 shrink-0 rounded-[7px] object-cover outline outline-1 -outline-offset-1 outline-white/10 sm:w-40", upcoming && "opacity-50")}
                    />
                  ) : (
                    <span className="flex aspect-video w-24 shrink-0 items-center justify-center rounded-[7px] bg-raised text-xs text-ink-3 sm:w-40" aria-hidden>
                      E{ep.n}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-[0.9375rem] font-semibold leading-snug">
                      {title}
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
                        {/* Phones wrap after the rating, which would leave this dot hanging. */}
                        {ep.rating && meta && <span aria-hidden className="max-sm:hidden">·</span>}
                        {meta}
                      </p>
                    )}
                  </div>
                  {entry && !upcoming && (
                    <EpisodeCheck done={done} onClick={() => mark(ep.n, done)} label={`season ${season}, episode ${ep.n}, ${ep.name}`} />
                  )}
                </div>
                {ep.overview && <Overview text={ep.overview} episode={title} onOpen={() => setReading({ title, text: ep.overview })} />}
              </li>
            );
          })}
        </ol>
      )}
      {data && data.episodes.length === 0 && <p className="text-sm text-ink-3">TMDB has no episode details for this season yet.</p>}
      {reading && (
        <Dialog title={reading.title} onClose={() => setReading(undefined)}>
          <p className="text-[0.9375rem] leading-relaxed text-ink-2">{reading.text}</p>
        </Dialog>
      )}
    </section>
  );
}

// Clamped to two lines; when that cuts text off, tapping it opens the rest in a dialog.
function Overview({ text, episode, onOpen }: { text: string; episode: string; onOpen: () => void }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const p = ref.current;
    if (!p) return;
    const observer = new ResizeObserver(() => setCut(p.scrollHeight > p.clientHeight));
    observer.observe(p);
    return () => observer.disconnect();
  }, [text]);

  return (
    <div className="relative text-[0.8125rem] leading-relaxed">
      <p ref={ref} className="line-clamp-2 text-ink-2">
        {text}
      </p>
      {cut && (
        // The ::after stretches the tap area over the text.
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`Read more: ${episode}`}
          onClick={onOpen}
          className="font-semibold text-ink-3 after:absolute after:inset-0 hover:text-ink"
        >
          Read more
        </button>
      )}
    </div>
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

