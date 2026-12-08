import { useAction, useConvexAuth, useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { useEnsureUser, useRequireSignIn } from "../App";
import { Highlight } from "../components/Header";
import { Icon } from "../components/icons";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { MorphCheck } from "../components/MorphCheck";
import { SlidingPill } from "../components/SlidingPill";
import { SharePanel } from "../components/SharePanel";
import { cn, errorMessage, img, plural, nextEpisode, showMeta, STATUS_LABEL, type Status } from "../lib/format";
import { episodesWatched } from "../../convex/tmdbMap";
import { providerLink } from "../lib/providers";
import { useEntriesByShow } from "../lib/hooks";
import { useRegion } from "../lib/region";
import { Link, navigate, setSearchParams, useSearchParam } from "../lib/router";

const TABS: Status[] = ["watching", "want", "finished", "dropped"];
type List = NonNullable<ReturnType<typeof useQuery<typeof api.lists.mine>>>[number] & { count: number };

export function Lists() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const requireSignIn = useRequireSignIn();
  const ensureUser = useEnsureUser();
  const viewer = useQuery(api.users.viewer);
  const [starting, setStarting] = useState(false);
  const mine = useQuery(api.lists.mine);
  const entries = useQuery(api.lists.myEntries);
  const lists = useMemo(() => {
    if (!mine || !entries) return mine === null ? null : undefined; // still loading until both arrive
    const counts = new Map<string, number>();
    for (const e of entries) counts.set(e.listId, (counts.get(e.listId) ?? 0) + 1);
    return mine.map((l) => ({ ...l, count: counts.get(l._id) ?? 0 }));
  }, [mine, entries]);
  const followed = useQuery(api.shared.followed);
  // The picked list and tab live in the URL, so coming back from a show page reopens them.
  const listId = useSearchParam("list");
  const fromLink = useSearchParam("l"); // /lists?l=<share token> opens that list, e.g. from a shared link's "Manage it"
  const list = lists?.find((l) => l._id === listId) ?? lists?.find((l) => l.shareToken === fromLink) ?? lists?.[0];

  if (isLoading || (isAuthenticated && lists === undefined)) {
    return <main id="main" className="mx-auto h-[60vh] max-w-[1360px]" aria-busy="true" />;
  }
  if (!isAuthenticated) {
    return (
      <main id="main" className="mx-auto max-w-[1360px] gutter py-24">
        <h1 className="font-display text-5xl font-semibold tracking-[-0.035em]">Your lists live here</h1>
        <p className="mt-4 max-w-md text-ink-2">
          Keep a Watchlist, track episodes, and share lists with friends. No account needed to start; sign in to keep them on every device.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={starting}
            onClick={() => {
              setStarting(true);
              ensureUser().finally(() => setStarting(false));
            }}
            className="press h-12 rounded-xl bg-accent px-6 font-semibold text-bg disabled:opacity-60"
          >
            {starting ? "One moment…" : "Start without an account"}
          </button>
          <button type="button" onClick={() => requireSignIn()} className="press h-12 rounded-xl border border-line-2 px-6 font-semibold hover:bg-hover hover:border-accent/40">
            Sign in
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      {viewer?.anonymous && (
        <div className="mx-auto max-w-[1360px] gutter pt-6">
          <p className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/10 py-2 pl-4 pr-2 text-sm text-ink-2">
            <span>These lists are saved in this browser only. Create a free account to keep them on every device.</span>
            <button
              type="button"
              onClick={() => requireSignIn("Create an account or sign in. The lists you've made so far come with you.")}
              className="press h-9 rounded-[calc(16px-8px-1px)] bg-accent px-3.5 text-[0.8125rem] font-semibold text-bg"
            >
              Keep my lists
            </button>
          </p>
        </div>
      )}
      {viewer && !viewer.anonymous && lists?.some((l) => l.count > 0) && (
        <div className="mx-auto max-w-[1360px] gutter pt-6">
          <Link
            to="/wrapped"
            className="press group flex items-center gap-4 rounded-[22px] bg-[radial-gradient(120%_140%_at_0%_0%,#6d3df5_0%,transparent_60%),radial-gradient(100%_140%_at_100%_100%,#f2b84b_0%,transparent_60%),#120d24] p-4 pr-5"
          >
            <span className="text-3xl" aria-hidden>
              ✨
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-semibold">Your Cue Wrapped</span>
              <span className="block text-sm text-white/75">Hours watched, top genres, your watcher personality.</span>
            </span>
            <Icon name="chevronDown" size={20} className="-rotate-90 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}
    <main id="main" className="mx-auto flex max-w-[1360px] flex-col gap-8 gutter pb-20 pt-8 lg:flex-row lg:items-start lg:pt-10">
      <Sidebar lists={lists ?? []} activeId={list?._id} onPick={(id) => setSearchParams({ list: id, tab: undefined })} followed={followed ?? []} />
      {list ? (
        <ListView key={list._id} list={list} onDeleted={() => setSearchParams({ list: undefined, tab: undefined })} />
      ) : (
        <section className="flex-1 rounded-3xl border border-line bg-surface p-8">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.03em]">No lists yet</h1>
          <p className="mt-2 text-ink-2">Add a show from Discover and it lands in your Watchlist, or create a list on the left.</p>
          <Link to="/" className="press mt-6 inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-bg">
            Discover shows
          </Link>
        </section>
      )}
    </main>
    </>
  );
}

function Sidebar({
  lists,
  activeId,
  onPick,
  followed,
}: {
  lists: List[];
  activeId?: Id<"lists">;
  onPick: (id: Id<"lists">) => void;
  followed: { token: string; name: string; owner: string; access: "view" | "edit" }[];
}) {
  const create = useMutation(api.lists.create);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name") ?? "");
    try {
      onPick(await create({ name }));
      setAdding(false);
      setError(undefined);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const row = "press flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 text-sm";
  return (
    <nav aria-label="Your lists" className="flex flex-col gap-1 lg:w-64 lg:shrink-0">
      <p className="eyebrow mb-2 ml-3">Your lists</p>
      <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
        {lists.map((l) => (
          <li key={l._id} className="shrink-0">
            <button
              type="button"
              onClick={() => onPick(l._id)}
              aria-current={l._id === activeId || undefined}
              className={cn(
                row,
                "w-full text-left",
                l._id === activeId ? "border border-line bg-surface font-semibold text-ink" : "text-ink-2 hover:bg-surface hover:text-ink",
              )}
            >
              <span className="truncate">{l.name}</span>
              <span className="text-ink-3">{l.count}</span>
            </button>
          </li>
        ))}
      </ul>
      {adding ? (
        <form onSubmit={submit} className="mt-2 flex flex-col gap-2">
          <label htmlFor="new-list" className="sr-only">
            New list name
          </label>
          <input
            id="new-list"
            name="name"
            autoFocus
            required
            maxLength={60}
            placeholder="e.g. Weekend with Ana"
            className="h-11 rounded-xl border border-line-2 bg-sunk px-3 text-sm outline-none placeholder:text-ink-3 focus:border-accent"
            onKeyDown={(e) => e.key === "Escape" && setAdding(false)}
          />
          <div className="flex gap-2">
            <button type="submit" className="press h-10 flex-1 rounded-xl bg-ink text-sm font-semibold text-bg">
              Create
            </button>
            <button type="button" onClick={() => setAdding(false)} className="press h-10 rounded-xl px-3 text-sm text-ink-2 hover:bg-surface">
              Cancel
            </button>
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="press mt-2 flex h-11 items-center justify-center gap-2 rounded-xl border border-dashed border-line-2 text-sm text-ink-2 hover:border-ink-3 hover:text-ink"
        >
          <Icon name="addSquare" size={18} /> New list
        </button>
      )}

      {followed.length > 0 && (
        <>
          <p className="eyebrow mb-2 ml-3 mt-7">Shared with you</p>
          <ul className="flex flex-col gap-1">
            {followed.map((f) => (
              <li key={f.token}>
                <Link to={`/l/${f.token}`} className={cn(row, "text-ink-2 hover:bg-surface hover:text-ink")}>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon name="group" size={18} className="shrink-0 text-ink-3" />
                    <span className="truncate">{f.name}</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink-3">
                    {f.access === "edit" && (
                      <>
                        <Icon name="pen" size={12} className="shrink-0 text-accent" />
                        <span className="sr-only">You can add shows ·</span>
                      </>
                    )}
                    <span className="truncate">{f.owner}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </nav>
  );
}

function ListView({ list, onDeleted }: { list: List; onDeleted: () => void }) {
  const own = useQuery(api.lists.entries, { listId: list._id, region: useRegion() });
  const loaded = useQuery(api.lists.myEntries) !== undefined; // useEntriesByShow is empty until it arrives
  const byShow = useEntriesByShow();
  // The list's own rows carry stored progress; overlay the user's one shared progress per show.
  const entries = useMemo(
    () =>
      loaded
        ? own?.map((e) => {
            const p = byShow.get(e.showId)?.[0];
            return p ? { ...e, status: p.status, season: p.season, episode: p.episode, rating: p.rating } : e;
          })
        : undefined,
    [own, loaded, byShow],
  );
  const rename = useMutation(api.lists.rename);
  const remove = useMutation(api.lists.remove);
  const setSharing = useMutation(api.lists.setSharing);
  const tabParam = useSearchParam("tab") as Status;
  const tab = TABS.includes(tabParam) ? tabParam : undefined;
  const setTab = (s: Status) => setSearchParams({ tab: s });
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState<"share">();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string>();
  const closePanel = useCallback(() => setPanel(undefined), []);

  const counts = Object.fromEntries(TABS.map((s) => [s, entries?.filter((e) => e.status === s).length ?? 0])) as Record<Status, number>;
  // Open on the first tab that has something in it.
  useEffect(() => {
    if (entries && !tab) setTab(TABS.find((s) => counts[s] > 0) ?? "want");
  }, [entries, tab, counts]);
  const active = tab ?? "watching";
  // Searching looks across every status, so a show is found whichever tab it sits in.
  const q = query.trim().toLowerCase();
  const rows = entries?.filter((e) => (q ? e.show?.title.toLowerCase().includes(q) : e.status === active)) ?? [];
  const episodes = entries?.reduce((n, e) => n + episodesWatched(e, e.show?.seasons), 0) ?? 0;

  const onRename = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await rename({ listId: list._id, name: String(new FormData(e.currentTarget).get("name") ?? "") });
      setEditing(false);
      setError(undefined);
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  const confirmDelete = useRef<HTMLDialogElement>(null);
  const onDelete = () => confirmDelete.current?.showModal();

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-8 lg:flex-row lg:items-start">
      <ConfirmDialog
        dialog={confirmDelete}
        title={`Delete “${list.name}”?`}
        body={`The list and its ${plural(list.count, "show")} are deleted, and anyone you shared it with loses it. This can't be undone.`}
        action="Delete list"
        busyLabel="Deleting…"
        onConfirm={async () => {
          await remove({ listId: list._id });
          onDeleted();
        }}
      />
      <section className="min-w-0 flex-1">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            {editing ? (
              <form onSubmit={onRename} className="flex flex-wrap items-center gap-2">
                <label htmlFor="list-name" className="sr-only">
                  List name
                </label>
                <input
                  id="list-name"
                  name="name"
                  defaultValue={list.name}
                  maxLength={60}
                  required
                  autoFocus
                  onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
                  className="h-14 min-w-0 rounded-xl border border-line-2 bg-sunk px-3 font-display text-3xl font-semibold tracking-[-0.03em] outline-none focus:border-accent"
                />
                <button type="submit" className="press h-11 rounded-xl bg-ink px-4 text-sm font-semibold text-bg">
                  Save
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-[clamp(2.25rem,4vw,3.25rem)] font-semibold leading-none tracking-[-0.035em]" title={list.name}>{list.name}</h1>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  aria-label="Rename list"
                  className="press flex size-11 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-surface hover:text-ink"
                >
                  <Icon name="pen" size={18} />
                </button>
              </div>
            )}
            {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
            <p className="mt-2.5 text-[0.9375rem] text-ink-2">
              {plural(list.count, "show")} · {counts.watching} in progress · {episodes} episodes watched
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete list"
              className="press flex size-11 items-center justify-center rounded-xl border border-line-2 text-ink-3 hover:border-danger/50 hover:text-danger"
            >
              <Icon name="trash" size={18} />
            </button>
            <button
              type="button"
              onClick={() => {
                // "Share list" shares it: the link works straight away. The panel can set it back to "Only me".
                if (panel !== "share" && list.visibility === "private") void setSharing({ listId: list._id, visibility: "link" });
                setPanel(panel === "share" ? undefined : "share");
              }}
              aria-expanded={panel === "share"}
              className="press flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-bg"
            >
              <Icon name="share" size={18} /> Share list
            </button>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {!q && (
          <div role="tablist" aria-label="Status" className="relative flex w-full gap-0.5 overflow-x-auto rounded-2xl border border-line bg-sunk p-1 sm:inline-flex sm:w-auto sm:max-w-full sm:gap-1">
            <SlidingPill active={active} className="rounded-[calc(16px-4px-1px)] bg-line ring-1 ring-inset ring-accent/25 shadow-[0_0_14px_rgba(242,184,75,0.12)]" />
            {TABS.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={active === s}
                data-active={active === s}
                aria-controls="list-rows"
                onClick={() => setTab(s)}
                className={cn(
                  // Phones: tighter type and padding so all four tabs fit the row without scrolling.
                  "press relative h-10 flex-1 shrink-0 whitespace-nowrap rounded-[calc(16px-4px-1px)] px-1.5 text-xs font-semibold transition-colors duration-300 sm:flex-none sm:px-3.5 sm:text-[0.8125rem]",
                  active === s ? "text-ink" : "text-ink-3 hover:text-ink",
                )}
              >
                {STATUS_LABEL[s]} <span className="font-medium opacity-60">{counts[s]}</span>
              </button>
            ))}
          </div>
          )}
          {q && (
            <p className="text-sm text-ink-2" role="status">
              {plural(rows.length, "match", "matches")} for “{query.trim()}”
            </p>
          )}
          <ListSearch value={query} onChange={setQuery} entries={entries ?? []} />
        </div>

        <div id="list-rows" role={q ? undefined : "tabpanel"} aria-busy={!entries} className="flex flex-col gap-2.5">
          {!entries ? (
            Array.from({ length: 3 }, (_, i) => <div key={i} className="skeleton h-[122px] rounded-[22px]" aria-hidden />)
          ) : q && rows.length === 0 ? (
            <div className="py-10 text-center text-ink-2">
              <p>No show in this list matches “{query.trim()}”.</p>
              <button type="button" onClick={() => setQuery("")} className="press mt-3 h-10 rounded-xl border border-line-2 px-4 text-sm font-semibold text-ink hover:bg-hover">
                Clear search
              </button>
            </div>
          ) : rows.length === 0 ? (
            <p className="py-10 text-center text-ink-2">
              Nothing marked “{STATUS_LABEL[active]}” yet.{" "}
              <Link to="/" className="font-semibold text-accent underline-offset-4 hover:underline">
                Find a show
              </Link>
            </p>
          ) : (
            rows.map((e) => <Row key={e._id} entry={e} onOpen={() => navigate(`/show/${e.showId}`)} />)
          )}
        </div>
      </section>

      {panel === "share" && <SharePanel list={list} onClose={closePanel} />}
    </div>
  );
}

/** Filters the open list by title, with this list's matching titles as arrow-key suggestions (same pattern as the header search). */
function ListSearch({ value, onChange, entries }: { value: string; onChange: (v: string) => void; entries: { _id: string; show: Doc<"shows"> | null }[] }) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);
  const q = value.trim().toLowerCase();
  const titles = q
    ? [...new Set(entries.flatMap((e) => (e.show ? [e.show.title] : [])))].filter((t) => t.toLowerCase().includes(q) && t.toLowerCase() !== q).slice(0, 6)
    : [];
  const open = focused && !dismissed && titles.length > 0;
  const pick = (title: string) => {
    onChange(title);
    setDismissed(true);
    setActive(-1);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!titles.length) return;
      e.preventDefault();
      setDismissed(false);
      const last = titles.length - 1;
      setActive((a) => (e.key === "ArrowDown" ? (a >= last ? 0 : a + 1) : a <= 0 ? last : a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && active >= 0) pick(titles[active]);
      else setDismissed(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (open) setDismissed(true);
      else onChange("");
    }
  };

  return (
    <div className="relative flex h-11 w-full items-center gap-2.5 rounded-xl border border-line-2 bg-sunk px-3.5 focus-within:border-accent sm:w-64">
      <Icon name="search" size={16} className="shrink-0 text-ink-3" />
      <label htmlFor={`${id}-q`} className="sr-only">
        Search this list
      </label>
      <input
        id={`${id}-q`}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        value={value}
        maxLength={100}
        autoComplete="off"
        onChange={(e) => {
          onChange(e.target.value);
          setDismissed(false);
          setActive(-1);
        }}
        onKeyDown={onKey}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Search this list"
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
        style={{ outline: "none" }}
      />
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Titles in this list"
          className="panel absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
        >
          {titles.map((t, i) => (
            <li
              key={t}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              onPointerDown={(e) => e.preventDefault()} // keep focus in the field until the click lands
              onPointerEnter={() => setActive(i)}
              onClick={() => pick(t)}
              className={cn("flex min-h-10 cursor-pointer items-center rounded-[calc(16px-6px-1px)] px-3", i === active && "bg-hover")}
            >
              <Highlight text={t} query={value.trim()} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * One show in a list, after Hulu's "WATCHING / UP NEXT" rows and Prime Video's circular episode actions:
 * an eyebrow says what's next, and the round button marks it watched while its ring shows overall progress.
 * Concentric corners, inner radius + padding = outer radius: poster 9px + 12px padding + 1px border = 22px card.
 */
function Row({ entry, onOpen }: { entry: Doc<"entries"> & { show: Doc<"shows"> | null }; onOpen: () => void }) {
  const update = useMutation(api.lists.update);
  const refresh = useAction(api.tmdb.refresh);
  const show = entry.show!;
  const seasons = show.seasons;
  // Shows added from Discover or search have no seasons until their details load; without them the row has no
  // episode or finish buttons. Fetch them here instead of waiting for the show page to be opened.
  const needsSeasons = show.type === "tv" && !seasons?.length;
  useEffect(() => {
    if (needsSeasons) refresh({ id: show._id }).catch(() => {}); // the row still works, just without episode buttons
  }, [needsSeasons, show._id, refresh]);
  const total = seasons?.reduce((a, b) => a + b, 0) ?? 0;
  const seen = episodesWatched(entry, seasons);
  const finished = entry.status === "finished";
  const next = show.type === "tv" && !finished ? nextEpisode(entry, seasons) : null;
  const pct = finished ? 1 : total ? seen / total : 0;
  const region = useRegion(); // outside the ?. below: optional chaining would skip the hook call
  const here = show.regions?.[region];
  const service = here?.items.find((p) => p.kinds.includes("Stream"))?.name ?? here?.items[0]?.name;
  const serviceLink = service ? providerLink(service, show.title, here?.link) : undefined;

  const [eyebrow, tone] = finished
    ? [`Finished${entry.rating ? ` · you rated it ${entry.rating}` : ""}`, "text-done"]
    : next
      ? [seen === 0 ? `Start with S${next.season} E${next.episode}` : `Up next · S${next.season} E${next.episode}`, "text-accent"]
      : [STATUS_LABEL[entry.status], "text-ink-3"];
  const detail = show.type === "tv" && total ? `${seen} of ${total} episodes · ${show.year ?? ""}`.replace(/ · $/, "") : showMeta(show);

  return (
    <div className="flex items-center gap-3 rounded-[22px] border border-line bg-surface p-3 transition-colors hover:border-line-2 hover:bg-raised sm:gap-4">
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
          onClick={() => update({ entryId: entry._id, status: "finished" })}
          aria-label={`Mark ${show.title} as watched`}
          title="Mark series as watched"
          // Same 48px round shape as the progress ring next to it.
          className="press flex size-12 shrink-0 items-center justify-center rounded-full text-ink-2 ring-1 ring-inset ring-line-2 hover:bg-hover hover:text-ink"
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
            update(
              show.type === "tv" && seasons?.length
                ? { entryId: entry._id, status: "watching", season: seasons.length, episode: Math.max(0, seasons[seasons.length - 1] - 1) }
                : { entryId: entry._id, status: "want" },
            )
          }
        >
          <Icon name="check" size={18} />
        </ProgressRing>
      ) : next ? (
        <ProgressRing
          pct={pct}
          label={`Mark S${next.season} E${next.episode} of ${show.title} as watched (${seen} of ${total} watched)`}
          // Ticking the last episode finishes the series, as on the show page.
          onClick={() => update({ entryId: entry._id, ...next, status: nextEpisode(next, seasons) ? "watching" : "finished" })}
        >
          <Icon name="check" size={18} />
        </ProgressRing>
      ) : show.type === "movie" ? (
        <ProgressRing pct={0} label={`Mark ${show.title} as watched`} onClick={() => update({ entryId: entry._id, status: "finished" })}>
          <Icon name="check" size={18} />
        </ProgressRing>
      ) : (
        <ProgressRing pct={0} label={`Where to watch ${show.title}`} onClick={onOpen}>
          <Icon name="open" size={16} />
        </ProgressRing>
      )}
    </div>
  );
}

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
