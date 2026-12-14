import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { m, useInView } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { useRequireSignIn } from "../lib/session";
import { cn, compact, errorMessage, plural, scoreColor, timeAgo } from "../lib/format";
import { Icon } from "./icons";
import { toast } from "./Toast";
import { NumberTicker } from "./magicui/number-ticker";

type Verdict = "love" | "hate";

const TIERS = [
  [8.5, "🔥", "Must-watch"],
  [7.5, "🍿", "Crowd-pleaser"],
  [6.5, "👍", "Worth a look"],
  [5, "🤷", "Mixed bag"],
  [0, "🥶", "Rough ride"],
] as const;

/** A playful name for a score; few votes means TMDB's number isn't telling much yet. */
export function tier(rating: number, votes: number): readonly [emoji: string, label: string] {
  if (!rating || votes < 10) return ["🆕", "Too new to call"];
  const [, emoji, label] = TIERS.find(([min]) => rating >= min)!;
  return [emoji, label];
}

/** The show page's score: a ring that fills to the rating, its verdict, and the Cue love meter. */
export function RatingDial({ show }: { show: Doc<"shows"> }) {
  const [emoji, label] = tier(show.rating, show.voteCount);
  const cue = useQuery(api.lists.cueRating, { showId: show._id });
  const reviews = useQuery(api.reviews.forShow, { showId: show._id });
  // Draw the arc whenever there's a number to match; few votes only changes the label ("Too new to call").
  const rated = show.rating > 0;
  const color = scoreColor(show.rating);
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
      <div className="relative size-24 shrink-0" role="img" aria-label={`TMDB rating ${show.rating.toFixed(1)} out of 10: ${label}`}>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90 overflow-visible" aria-hidden>
          <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="9" className="text-white/[0.08]" />
          {rated && (
            // The fill is drawn by the dash itself and only *animated* by CSS (.ring-fill), so it's always right even if
            // the animation never runs. (Motion's pathLength depended on lazily loaded code and sometimes stayed empty.)
            <circle
              key={show._id}
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke={color}
              strokeWidth="9"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${show.rating / 10} 1`}
              className="ring-fill"
              style={{ filter: `drop-shadow(0 0 6px ${color})` }}
            />
          )}
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden>
          <NumberTicker key={show._id} value={show.rating} decimalPlaces={1} className="font-display text-[1.625rem] font-semibold leading-none tracking-[-0.02em]" />
          <span className="mt-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-3">of 10</span>
        </span>
      </div>
      <div className="min-w-0">
        <p className="font-display text-2xl font-semibold tracking-[-0.02em]">
          <span aria-hidden>{emoji}</span> {label}
        </p>
        <p className="mt-1 text-xs text-ink-3">TMDB · {compact(show.voteCount)} votes</p>
        {cue && (
          <p className="mt-1 text-xs text-ink-3">
            Cue ·{" "}
            <span className="font-semibold tabular-nums" style={{ color: scoreColor(cue.rating) }}>
              {cue.rating.toFixed(1)}
            </span>{" "}
            from {cue.count} ratings
          </p>
        )}
        <LoveMeter loves={reviews?.loves ?? 0} hates={reviews?.hates ?? 0} className="mt-3" />
      </div>
    </div>
  );
}

function LoveMeter({ loves, hates, className }: { loves: number; hates: number; className?: string }) {
  // Fill when scrolled into view: the reviews meter sits far down the page, so a fill on mount played unseen.
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true });
  const total = loves + hates;
  if (!total) return null;
  const pct = Math.round((loves / total) * 100);
  return (
    <div className={cn("w-60 max-w-full", className)}>
      <p className="flex justify-between gap-3 text-xs">
        <span className="flex items-center gap-1 font-semibold text-ink"><VerdictIcon verdict="love" size={14} className="text-accent" /> {pct}% loved it</span>
        <span className="text-ink-3">
          {plural(total, "review")}
        </span>
      </p>
      <div
        ref={ref}
        className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-danger/70"
        role="meter"
        aria-label="Share of Cue reviews that loved it"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        {/* CSS transition from 0 to the real value once seen. scaleX, not width: no layout per frame. */}
        <div className="h-full w-full origin-left rounded-full bg-accent transition-transform duration-1000 ease-out-soft motion-reduce:transition-none" style={{ transform: `scaleX(${seen ? pct / 100 : 0})` }} />
      </div>
    </div>
  );
}

// Each review gets a silly pen name derived from the review's own id: stable for that review,
// but different on every show, so it can't be used to follow one person around.
const ALIASES = ["Popcorn Goblin", "Couch Potato", "Night Owl", "Remote Hog", "Credits Watcher", "Snack Bandit", "Binge Wizard", "Sofa Critic", "Spoiler Dodger", "Trailer Skipper", "Pause Masher", "Blanket Burrito"];
const alias = (id: string) => ALIASES[[...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % ALIASES.length];

/** Cue's own love/hate marks (Solar hearts), the same on every device. Coloured by the text around them unless given a class. */
export function VerdictIcon({ verdict, size = 16, className }: { verdict: Verdict; size?: number; className?: string }) {
  return <Icon name={verdict === "love" ? "heart" : "heartBroken"} size={size} className={cn("inline-block shrink-0 align-[-0.125em]", className)} />;
}
const tint = (v: Verdict) => (v === "love" ? "text-accent" : "text-danger");

const VERDICTS: { id: Verdict; label: string; on: string; prompt: string }[] = [
  { id: "love", label: "Loved it", on: "bg-accent text-bg border-accent", prompt: "What hooked you? No spoilers, please." },
  { id: "hate", label: "Hated it", on: "bg-danger text-bg border-danger", prompt: "What ruined it for you? No spoilers, please." },
];

/** "Love it or hate it?": anonymous reviews for one show. */
export function Reviews({ show }: { show: Doc<"shows"> }) {
  const data = useQuery(api.reviews.forShow, { showId: show._id });
  const [filter, setFilter] = useState<Verdict>();
  const items = data?.items.filter((r) => !filter || r.verdict === filter) ?? [];
  if (data === null) return null; // show was removed

  return (
    <section aria-labelledby="reviews-title" className="mx-auto max-w-[1360px] gutter pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-10">
        <div>
          <h2 id="reviews-title" className="font-display text-3xl font-semibold tracking-[-0.03em]">
            Love it or hate it?
          </h2>
          <p className="mt-1.5 text-sm text-ink-2">Reviews are anonymous: no names, no profiles, just opinions.</p>
        </div>
        {data && <LoveMeter loves={data.loves} hates={data.hates} />}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start">
        <Composer show={show} mine={data?.mine ?? null} />

        <div aria-busy={data === undefined}>
          {data && data.items.length > 0 && (
            <div className="mb-4 flex gap-2" role="group" aria-label="Show reviews">
              {[undefined, "love", "hate"].map((f) => (
                <button
                  key={f ?? "all"}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f as Verdict | undefined)}
                  className={cn(
                    "press h-9 rounded-full px-3.5 text-[0.8125rem] font-medium",
                    filter === f ? "bg-ink text-bg" : "border border-line-2 text-ink-2 hover:bg-hover hover:text-ink hover:border-accent/40",
                  )}
                >
                  {f ? (
                    <span className="flex items-center gap-1.5">
                      <VerdictIcon verdict={f as Verdict} size={14} className={filter === f ? undefined : tint(f as Verdict)} />
                      {f === "love" ? `Loved (${data.loves})` : `Hated (${data.hates})`}
                    </span>
                  ) : (
                    "All"
                  )}
                </button>
              ))}
            </div>
          )}
          {data === undefined ? (
            <div className="flex flex-col gap-3">
              <div className="skeleton h-28 rounded-2xl" />
              <div className="skeleton h-20 rounded-2xl" />
            </div>
          ) : items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line-2 px-5 py-8 text-center text-sm text-ink-2">
              {data.items.length ? "None of those yet." : "No reviews yet. Be the first to love it or hate it."}
            </p>
          ) : (
            <ul className="columns-1 gap-4 md:columns-2">
              {items.map((r, i) => (
                <m.li
                  key={r._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.04, 0.3) }}
                  className={cn(
                    "mb-4 break-inside-avoid rounded-2xl border bg-surface p-5",
                    r.verdict === "love" ? "border-accent/25" : "border-danger/25",
                  )}
                >
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span className={cn("rounded-full px-2.5 py-1 font-semibold", r.verdict === "love" ? "bg-accent/15 text-accent" : "bg-danger/15 text-danger")}>
                      <span className="flex items-center gap-1"><VerdictIcon verdict={r.verdict} size={13} />{r.verdict === "love" ? "Loved it" : "Hated it"}</span>
                    </span>
                    <span className="font-medium text-ink-2">{r.mine ? "You" : alias(r._id)}</span>
                    <span className="text-ink-3">· {timeAgo(r.updatedAt)}</span>
                  </p>
                  <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-ink">{r.text}</p>
                </m.li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

type Mine = { verdict: Verdict; text: string } | null;

function Composer({ show, mine }: { show: Doc<"shows">; mine: Mine }) {
  const { isAuthenticated } = useConvexAuth();
  const viewer = useQuery(api.users.viewer);
  const requireSignIn = useRequireSignIn();
  const save = useMutation(api.reviews.save);
  const remove = useMutation(api.reviews.remove);
  const [verdict, setVerdict] = useState<Verdict>();
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  // Load the viewer's own review into the form when it arrives or changes elsewhere.
  useEffect(() => {
    if (!mine) return;
    setVerdict(mine.verdict);
    setText(mine.text);
  }, [mine?.verdict, mine?.text]);

  const run = async (p: () => Promise<unknown>) => {
    setBusy(true);
    setError(undefined);
    try {
      await p();
      setEditing(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!verdict) return setError("Pick one first: loved it or hated it?");
    // The draft stays in the form while the sign-in dialog is open.
    // Anonymous sessions can keep lists but not review (spam): both need a real, free account here.
    if (!isAuthenticated || !viewer || viewer.anonymous) {
      return requireSignIn("Sign in or create a free account to post your review. It's still shown without your name.");
    }
    void run(() => save({ showId: show._id, verdict, text }));
  };

  if (mine && !editing) {
    const v = VERDICTS.find((x) => x.id === mine.verdict)!;
    return (
      <div className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-6">
        <p className="eyebrow text-ink-3">Your review</p>
        <p className="font-display text-xl font-semibold">
          <VerdictIcon verdict={v.id} size={20} className={tint(v.id)} /> You {mine.verdict === "love" ? "loved" : "hated"} {show.title}
        </p>
        <p className="whitespace-pre-line break-words text-sm leading-relaxed text-ink-2">{mine.text}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setEditing(true)} className="press h-10 rounded-xl border border-line-2 px-4 text-sm font-semibold hover:bg-hover hover:border-accent/40">
            Edit
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const { verdict, text } = mine;
                await remove({ showId: show._id });
                setVerdict(undefined);
                setText("");
                toast("Review deleted", () => save({ showId: show._id, verdict, text }));
              })
            }
            className="press h-10 rounded-xl px-4 text-sm font-medium text-ink-3 hover:bg-hover hover:text-danger"
          >
            Delete review
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    );
  }

  const active = VERDICTS.find((x) => x.id === verdict);
  const length = text.trim().length;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-6">
      <div role="radiogroup" aria-label="Your verdict" className="grid grid-cols-2 gap-2">
        {VERDICTS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="radio"
            aria-checked={verdict === v.id}
            onClick={() => setVerdict(v.id)}
            className={cn(
              "press flex h-14 items-center justify-center gap-2 rounded-2xl border text-[0.9375rem] font-semibold",
              verdict === v.id ? v.on : "border-line-2 bg-raised text-ink-2 hover:bg-hover hover:text-ink",
            )}
          >
            <m.span aria-hidden className="flex" animate={verdict === v.id ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.35 }}>
              <VerdictIcon verdict={v.id} size={20} className={verdict === v.id ? undefined : tint(v.id)} />
            </m.span>
            {v.label}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {verdict === "hate" ? "Why do you hate it?" : verdict === "love" ? "Why do you love it?" : "Why?"}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          rows={4}
          required
          placeholder={active?.prompt ?? "Pick a side, then tell everyone why. No spoilers, please."}
          className="resize-y rounded-xl border border-line-2 bg-sunk px-3.5 py-3 text-[0.9375rem] font-normal leading-relaxed text-ink outline-none placeholder:text-ink-3 focus:border-accent"
        />
        <span className={cn("self-end text-xs font-normal", length > 480 ? "text-danger" : "text-ink-3")}>{text.length} / 500</span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy || length < 3}
          className="press h-12 flex-1 rounded-xl bg-accent text-[0.9375rem] font-semibold text-bg disabled:opacity-50"
        >
          {busy ? "Posting…" : mine ? "Update review" : "Post anonymously"}
        </button>
        {mine && (
          <button type="button" onClick={() => setEditing(false)} className="press h-12 rounded-xl px-4 text-sm font-medium text-ink-3 hover:bg-hover hover:text-ink">
            Cancel
          </button>
        )}
      </div>
      <p className="text-xs leading-relaxed text-ink-3">Your name is never shown. Your account only lets you edit or delete this review later.</p>
    </form>
  );
}
