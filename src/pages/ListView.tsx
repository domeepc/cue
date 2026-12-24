import { useMutation, useQuery } from "convex/react";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import { Icon } from "../components/icons";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { SlidingPill } from "../components/SlidingPill";
import { SharePanel } from "../components/SharePanel";
import { cn, errorMessage, plural, STATUS_LABEL, type Status } from "../lib/format";
import { episodesWatched } from "../../convex/tmdbMap";
import { useEntriesByShow } from "../lib/hooks";
import { useRegion } from "../lib/region";
import { Link, setSearchParams, useSearchParam } from "../lib/router";
import { ListSearch } from "./ListSearch";
import { Row } from "./ListRow";

const TABS: Status[] = ["watching", "want", "finished", "dropped"];
export type List = NonNullable<ReturnType<typeof useQuery<typeof api.lists.mine>>>[number] & { count: number };

export function ListView({ list, onDeleted }: { list: List; onDeleted: () => void }) {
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
  const search = useDeferredValue(query).trim(); // the field stays quick while a long list catches up
  const q = search.toLowerCase();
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
              {plural(rows.length, "match", "matches")} for “{search}”
            </p>
          )}
          <ListSearch value={query} onChange={setQuery} entries={entries ?? []} />
        </div>

        <div id="list-rows" role={q ? undefined : "tabpanel"} aria-busy={!entries} className="flex flex-col gap-2.5">
          {!entries ? (
            Array.from({ length: 3 }, (_, i) => <div key={i} className="skeleton h-[122px] rounded-[22px]" aria-hidden />)
          ) : q && rows.length === 0 ? (
            <div className="py-10 text-center text-ink-2">
              <p>No show in this list matches “{search}”.</p>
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
            rows.map((e) => <Row key={e._id} entry={e} />)
          )}
        </div>
      </section>

      {panel === "share" && <SharePanel list={list} onClose={closePanel} />}
    </div>
  );
}
