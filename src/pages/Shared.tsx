import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { useEnsureUser } from "../lib/session";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { Icon } from "../components/icons";
import { AvatarCircles } from "../components/magicui/avatar-circles";
import { BlurFade } from "../components/magicui/blur-fade";
import { toast } from "../components/Toast";
import { cn, errorMessage, nextEpisode, plural, posterSrcSet } from "../lib/format";
import { useEntriesByShow } from "../lib/hooks";
import { Link, navigate } from "../lib/router";

type View = NonNullable<ReturnType<typeof useQuery<typeof api.shared.view>>>;
type Entry = View["entries"][number];
type Watcher = Entry["watchers"][number];

/** "you, Ana and Ivo" */
const names = (ws: Watcher[]) => {
  const n = ws.map((w) => (w.you ? "you" : w.name));
  return n.length <= 1 ? (n[0] ?? "") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
};
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One line for the people under a poster: who has watched it and who is part way through. */
function watchedLine(ws: Watcher[]) {
  const done = ws.filter((w) => w.state === "finished");
  const going = ws.filter((w) => w.state === "watching");
  const parts = [];
  if (done.length) parts.push(`Watched by ${names(done)}`);
  if (going.length) parts.push(`${capital(names(going))} ${going.length === 1 && !going[0].you ? "is" : "are"} watching`);
  return parts.join(" · ");
}

/** What a friend sees when opening a shared link. Works without an account. */
export function Shared({ token }: { token: string }) {
  const data = useQuery(api.shared.view, { token });
  const byShow = useEntriesByShow();
  const ensureUser = useEnsureUser();
  const follow = useMutation(api.shared.follow);
  const unfollow = useMutation(api.shared.unfollow);
  const saveCopy = useMutation(api.shared.saveCopy);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) document.title = `${data.name} · shared on Cue`;
    return () => {
      document.title = "Cue — Where to watch, what you've seen";
    };
  }, [data]);

  if (data === undefined) return <main id="main" className="mx-auto h-[60vh] max-w-[1360px]" aria-busy="true" />;
  if (data === null) {
    return (
      <main id="main" className="mx-auto max-w-[1360px] gutter py-24">
        <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">This link no longer works</h1>
        <p className="mt-3 max-w-md text-ink-2">The owner may have reset it or made the list private. Ask them for a new link.</p>
        <Link to="/" className="press mt-8 inline-flex h-12 items-center rounded-xl bg-accent px-6 font-semibold text-bg">
          Discover shows
        </Link>
      </main>
    );
  }

  const act = async (fn: () => Promise<unknown>) => {
    setError(undefined);
    try {
      await ensureUser(); // joining, marking and editing work without an account
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const editable = data.access === "edit";
  const people = data.members.map((m) => (m.you ? "You" : m.name));
  const peopleText = people.length <= 3 ? people.join(", ") : `${people.slice(0, 2).join(", ")} and ${people.length - 2} others`;

  return (
    <main id="main" className="mx-auto max-w-[1360px] gutter pb-20 pt-10 sm:pt-14">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="mb-3 text-[0.8125rem] font-semibold uppercase tracking-[0.08em] text-accent">Shared by {data.owner}</p>
          <h1 className="font-display text-[clamp(2.5rem,5vw,4rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance">{data.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <span className="flex items-center gap-2.5">
              <AvatarCircles people={data.members} max={5} size={30} />
              <span className="text-sm text-ink-2">
                <span className="sr-only">In this list: </span>
                {peopleText}
              </span>
            </span>
            <span
              className={cn(
                "flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold",
                editable ? "border-accent/40 bg-accent/10 text-accent" : "border-line-2 text-ink-2",
              )}
            >
              <Icon name={editable ? "pen" : "list"} size={14} />
              {editable ? "Everyone can add shows" : "View only"}
            </span>
            <span className="text-sm text-ink-3">
              {plural(data.entries.length, "show")}
            </span>
          </div>
        </div>
        {data.isOwner ? (
          <Link to={`/lists?l=${token}`} className="press flex h-12 items-center gap-2 rounded-xl border border-line-2 px-5 text-sm font-semibold hover:bg-hover hover:border-accent/40">
            <Icon name="pen" size={18} /> This is your list. Manage it
          </Link>
        ) : (
          <div className="flex max-w-md flex-col items-start gap-2 sm:items-end">
            <div className="flex flex-wrap gap-2 sm:justify-end">
              {data.canEdit && (
                <button
                  type="button"
                  // Joining first puts the list under "Add to shared list" on every show page.
                  onClick={() => act(async () => (await follow({ token }), navigate("/")))}
                  className="press flex h-12 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-bg hover:brightness-110"
                >
                  <Icon name="add" size={18} /> Add shows
                </button>
              )}
              <button
                type="button"
                aria-pressed={data.following}
                onClick={() => act(() => (data.following ? unfollow({ token }) : follow({ token })))}
                className={cn(
                  "press flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-semibold",
                  data.following ? "border border-line-2 text-ink hover:bg-hover hover:border-accent/40" : "bg-ink text-bg",
                )}
              >
                <Icon name={data.following ? "check" : "group"} size={18} />
                {data.following ? "Joined" : "Join"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  act(async () => {
                    setSaving(true);
                    try {
                      navigate(`/lists?list=${await saveCopy({ token })}`);
                    } finally {
                      setSaving(false);
                    }
                  })
                }
                className="press flex h-12 items-center gap-2 rounded-xl border border-line-2 px-5 text-sm font-semibold text-ink hover:bg-hover hover:border-accent/40 disabled:opacity-60"
              >
                <Icon name="copy" size={18} /> {saving ? "Saving…" : "Save a copy"}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-ink-3 sm:text-right">
              {data.canEdit ? "To add a show, open it and pick this list under “Add to shared list”. " : ""}
              {data.following
                ? "Anyone with this link can see your name and which of its shows you’ve watched. The list’s people also see the episode you’re on."
                : "Joining, or marking a show watched, adds you to this list. Then anyone with this link, signed in or not, can see your name and which of its shows you’ve watched. The list’s people also see the episode you’re on."}
            </p>
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="mb-6 text-sm text-danger">
          {error}
        </p>
      )}

      {data.entries.length === 0 ? (
        <p className="rounded-3xl border border-line bg-surface p-8 text-ink-2">
          This list is empty for now.{data.canEdit && !data.isOwner ? " Be the first to add a show." : ""}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] sm:gap-x-5">
          {data.entries.map((e, i) => (
            <li key={e.key}>
              <BlurFade delay={Math.min(i * 0.03, 0.3)}>
                <SharedCard token={token} entry={e} mine={byShow.get(e.key)?.[0]} index={i} canEdit={data.canEdit} ownerName={data.owner} act={act} />
              </BlurFade>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function SharedCard({
  token,
  entry: e,
  mine,
  index,
  canEdit,
  ownerName,
  act,
}: {
  token: string;
  entry: Entry;
  /** The viewer's own progress on the show, if they track it. */
  mine?: Doc<"entries">;
  index: number;
  canEdit: boolean;
  ownerName: string;
  act: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const setWatched = useMutation(api.shared.setWatched);
  const update = useMutation(api.lists.update);
  const removeShow = useMutation(api.shared.removeShow);
  const before = useRef<Doc<"entries">>(undefined); // your place when you ticked it, so un-ticking a mis-tap brings it back
  const [busy, setBusy] = useState(false);
  const confirmRemove = useRef<HTMLDialogElement>(null);
  const href = `/show/${e.key}`;
  const srcSet = posterSrcSet(e.show.posterPath);
  const seen = e.yours === "finished";
  const owner = e.watchers.find((w) => w.owner);
  // The owner's next episode (stored progress is the last one watched), shown in place of their "is watching".
  const next =
    owner?.state === "watching" && e.show.type === "tv" && e.season !== undefined && e.episode !== undefined
      ? nextEpisode({ season: e.season, episode: e.episode }, e.show.seasons)
      : null;
  const perSeason = next && e.show.seasons?.[next.season - 1];
  const line = watchedLine(next ? e.watchers.filter((w) => !w.owner) : e.watchers);
  const finished = e.watchers.filter((w) => w.state === "finished").length;
  const run = (fn: () => Promise<unknown>) => {
    setBusy(true);
    void act(fn).finally(() => setBusy(false));
  };

  const toggleWatched = async () => {
    if (!seen) {
      await setWatched({ token, showId: e.key, watched: true });
      before.current = mine;
      return;
    }
    const was = before.current;
    before.current = undefined;
    if (was) return update({ entryId: was._id, status: was.status, season: was.season, episode: was.episode });
    await setWatched({ token, showId: e.key, watched: false });
    if (mine) toast(`Marked ${e.show.title} as not watched`, () => update({ entryId: mine._id, status: "finished" }));
  };

  return (
    <article className="card-lift group">
      {/* The poster opens the show page. The watched toggle sits over it as a sibling: a button can't live in a link. */}
      <div className="relative">
        <Link
          to={href}
          aria-label={`Details for ${e.show.title}`}
          className="relative block aspect-[2/3] overflow-hidden rounded-[22px] bg-raised ring-1 ring-white/[0.06] transition-shadow group-hover:ring-accent/40"
        >
          {srcSet ? (
            <img
              srcSet={srcSet}
              sizes="(min-width: 640px) 200px, 45vw"
              src={srcSet.split(" ")[0]}
              alt=""
              width={342}
              height={513}
              loading={index < 6 ? "eager" : "lazy"}
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            <span className="flex size-full items-end p-4 font-display text-xl font-semibold">{e.show.title}</span>
          )}
          {e.watchers.length > 0 && (
            <>
              <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
              {/* Dark glass, not the light .frosted: the initials and count must stay readable on bright posters. */}
              <span
                className={cn(
                  "frosted-dark absolute bottom-1.5 left-1.5 flex h-9 items-center gap-1.5 rounded-full bg-[rgb(12_12_16/0.8)] py-1 pl-1",
                  finished > 0 ? "pr-2.5" : "pr-1",
                )}
              >
                <AvatarCircles
                  people={e.watchers.map((w) => ({ name: w.you ? "You" : w.name, dot: w.state === "finished" ? "done" : "progress" }))}
                  max={3}
                  size={26}
                  ringClassName="ring-[#17171d]"
                />
                {finished > 0 && (
                  <span className="text-xs font-semibold tabular-nums text-white">
                    {finished}
                    <span className="sr-only"> watched</span>
                  </span>
                )}
              </span>
            </>
          )}
        </Link>
        <button
          type="button"
          disabled={busy}
          aria-pressed={seen}
          aria-label={seen ? `You watched ${e.show.title}. Mark as not watched` : `Mark ${e.show.title} as watched`}
          title={seen ? "Watched" : "Mark as watched"}
          onClick={() => run(toggleWatched)}
          // 36px circle 6px from the corner; ::before widens the tap area to 44px.
          className={cn(
            "press absolute right-1.5 top-1.5 flex size-9 items-center justify-center rounded-full before:absolute before:-inset-1 before:content-[''] disabled:opacity-60",
            // Darker than .frosted-dark's 60% so the white tick holds 7:1 even on a white poster.
            seen ? "bg-done text-bg shadow-[0_0_16px_rgba(155,227,138,0.45)]" : "frosted-dark bg-[rgb(12_12_16/0.8)] text-white hover:bg-black/90",
          )}
        >
          <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden>
            <path d="M5 12.5L9.5 17L19 7" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">
            <Link to={href} className="hover:text-accent">
              {e.show.title}
            </Link>
          </h2>
          {/* Each item keeps to itself, so a narrow card wraps between items, never inside one. */}
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-3">
            <span className="flex items-center gap-1">
              <Icon name="star" size={12} className="text-accent" />
              <span className="font-semibold text-ink">{e.show.rating ? e.show.rating.toFixed(1) : "–"}</span>
            </span>
            {e.show.year && <span>· {e.show.year}</span>}
            {"myRating" in e && e.myRating && (
              <span className="whitespace-nowrap">
                · {owner?.you ? "You" : ownerName.split(" ")[0]}: <span className="font-semibold text-ink-2">{e.myRating}/10</span>
              </span>
            )}
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            disabled={busy}
            aria-label={`Remove ${e.show.title} from this list`}
            title="Remove from list"
            onClick={() => confirmRemove.current?.showModal()}
            className="press -mr-1.5 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-hover hover:text-danger disabled:opacity-60"
          >
            <Icon name="trash" size={16} />
          </button>
        )}
      </div>
      {next && (
        <p className="mt-1.5 px-0.5 text-xs text-ink-2">
          {owner!.you ? "You're" : `${owner!.name.split(" ")[0]} is`} up to{" "}
          <span className="font-semibold text-accent tabular-nums">
            S{next.season} · E{next.episode}
          </span>
          {perSeason ? <span className="text-ink-3"> of {perSeason}</span> : null}
        </p>
      )}
      {line && <p className={cn("px-0.5 text-xs leading-snug text-ink-3", next ? "mt-0.5" : "mt-1.5")}>{line}</p>}
      {canEdit && (
        <ConfirmDialog
          dialog={confirmRemove}
          title={`Remove “${e.show.title}”?`}
          body="It comes off this list for everyone who joined."
          action="Remove show"
          busyLabel="Removing…"
          onConfirm={() => removeShow({ token, showId: e.key })}
        />
      )}
    </article>
  );
}
