import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useMemo, useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { useEnsureUser, useRequireSignIn } from "../lib/session";
import { Icon } from "../components/icons";
import { cn, errorMessage } from "../lib/format";
import { useTitle } from "../lib/hooks";
import { Link, setSearchParams, useSearchParam } from "../lib/router";
import { ListView } from "./ListView";
import type { List } from "./ListView";

export function Lists() {
  useTitle("My lists · Cue");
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
          <p className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/10 p-4 text-sm text-ink-2">
            <span>These lists are saved in this browser only. Create a free account to keep them on every device.</span>
            <button
              type="button"
              onClick={() => requireSignIn("Create an account or sign in. The lists you've made so far come with you.")}
              className="press h-9 rounded-lg bg-accent px-3.5 text-[0.8125rem] font-semibold text-bg"
            >
              Keep my lists
            </button>
          </p>
        </div>
      )}
    <main id="main" className="mx-auto flex max-w-[1360px] flex-col gap-8 gutter pb-12 pt-8 lg:flex-row lg:items-start lg:pt-10">
      <Sidebar lists={lists ?? []} activeId={list?._id} onPick={(id) => setSearchParams({ list: id, tab: undefined })} followed={followed ?? []} />
      {list ? (
        <ListView key={list._id} list={list} onDeleted={() => setSearchParams({ list: undefined, tab: undefined })} />
      ) : (
        <section className="flex-1 rounded-3xl border border-line bg-surface p-8">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.03em]">No lists yet</h1>
          <p className="mt-2 text-ink-2">Add a show from Discover and it lands in your Watchlist, or create a list with “New list”.</p>
          <Link to="/" className="press mt-6 inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-bg">
            Discover shows
          </Link>
        </section>
      )}
      {/* Phones: after the shows, so your own list comes first. Wider screens have it in the sidebar. */}
      <Followed followed={followed ?? []} className="lg:hidden" />
    </main>
      {viewer && !viewer.anonymous && lists?.some((l) => l.count > 0) && (
        <div className="mx-auto max-w-[1360px] gutter pb-20">
          <Link
            to="/wrapped"
            className="press group flex items-center gap-4 rounded-[22px] bg-[radial-gradient(120%_140%_at_0%_0%,#6d3df5_0%,transparent_60%),radial-gradient(100%_140%_at_100%_100%,#f2b84b_0%,transparent_60%)] bg-[#120d24] p-4 pr-5"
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
    </>
  );
}

type FollowedList = { token: string; name: string; owner: string; access: "view" | "edit" };
const ROW = "press flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 text-sm";

function Sidebar({
  lists,
  activeId,
  onPick,
  followed,
}: {
  lists: List[];
  activeId?: Id<"lists">;
  onPick: (id: Id<"lists">) => void;
  followed: FollowedList[];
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

  return (
    <nav aria-label="Your lists" className="flex flex-col gap-1 lg:w-64 lg:shrink-0">
      <p className="eyebrow mb-2 ml-3">Your lists</p>
      <div className="flex gap-2 lg:flex-col">
        <ul className="flex min-w-0 gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
          {lists.map((l) => (
            <li key={l._id} className="shrink-0">
              <button
                type="button"
                onClick={() => onPick(l._id)}
                aria-current={l._id === activeId || undefined}
                className={cn(
                  ROW,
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
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="press flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-dashed border-line-2 px-3 text-sm text-ink-2 hover:border-ink-3 hover:text-ink"
          >
            <Icon name="addSquare" size={18} /> New list
          </button>
        )}
      </div>
      {adding && (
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
      )}

      <Followed followed={followed} className="mt-7 hidden lg:block" />
    </nav>
  );
}

function Followed({ followed, className }: { followed: FollowedList[]; className: string }) {
  if (!followed.length) return null;
  return (
    <div className={className}>
      <p className="eyebrow mb-2 ml-3">Shared with you</p>
      <ul className="flex flex-col gap-1">
        {followed.map((f) => (
          <li key={f.token}>
            <Link to={`/l/${f.token}`} className={cn(ROW, "text-ink-2 hover:bg-surface hover:text-ink")}>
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
    </div>
  );
}
