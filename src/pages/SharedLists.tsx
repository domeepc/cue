import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useRequireSignIn } from "../lib/session";
import { Icon } from "../components/icons";
import { AvatarCircles } from "../components/magicui/avatar-circles";
import { img, plural, timeAgo } from "../lib/format";
import { useTitle } from "../lib/hooks";
import { Link } from "../lib/router";

type Hub = NonNullable<ReturnType<typeof useQuery<typeof api.shared.hub>>>;
type Card = Hub["byYou"][number];
type Update = Hub["feed"][number];

/** Lists you shared, lists shared with you, and what the people in them watched lately. */
export function SharedLists() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const requireSignIn = useRequireSignIn();
  const hub = useQuery(api.shared.hub);
  useTitle("Shared lists · Cue");

  if (isLoading || (isAuthenticated && hub === undefined)) {
    return <main id="main" className="mx-auto h-[60vh] max-w-[1360px]" aria-busy="true" />;
  }
  if (!hub) {
    return (
      <main id="main" className="mx-auto max-w-[1360px] gutter py-24">
        <h1 className="font-display text-5xl font-semibold tracking-[-0.035em]">Watch together</h1>
        <p className="mt-4 max-w-md text-ink-2">Lists you share and lists friends share with you live here, with what everyone watched lately.</p>
        <button type="button" onClick={() => requireSignIn()} className="press mt-8 h-12 rounded-xl bg-accent px-6 font-semibold text-bg">
          Sign in
        </button>
      </main>
    );
  }

  return (
    <main id="main" className="mx-auto flex max-w-[1360px] flex-col gap-10 gutter pb-20 pt-8 lg:flex-row lg:items-start lg:pt-10">
      <div className="flex min-w-0 flex-1 flex-col gap-10">
        <h1 className="font-display text-[clamp(2.25rem,4vw,3.25rem)] font-semibold leading-none tracking-[-0.035em]">Shared lists</h1>
        <Section title="Shared by you" mine cards={hub.byYou} empty="None of your lists are shared yet. Open a list in My lists and pick “Share list”." />
        <Section title="Shared with you" cards={hub.withYou} empty="When a friend sends you a list link and you join it, it shows up here." />
      </div>
      <aside aria-labelledby="feed-title" className="lg:w-[380px] lg:shrink-0">
        <h2 id="feed-title" className="eyebrow mb-3 ml-1">
          Your party lately
        </h2>
        {hub.feed.length === 0 ? (
          <p className="rounded-[22px] border border-line bg-surface p-5 text-sm text-ink-2">
            Nothing yet. When people in your shared lists watch episodes, you’ll see it here.
          </p>
        ) : (
          <ol className="flex flex-col gap-2">
            {hub.feed.map((u) => (
              <FeedRow key={`${u.who}-${u.showId}-${u.at}`} u={u} />
            ))}
          </ol>
        )}
      </aside>
    </main>
  );
}

function Section({ title, cards, empty, mine = false }: { title: string; cards: Card[]; empty: string; mine?: boolean }) {
  return (
    <section>
      <p className="eyebrow mb-3 ml-1">{title}</p>
      {cards.length === 0 ? (
        <p className="rounded-[22px] border border-dashed border-line-2 p-5 text-sm text-ink-2">{empty}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {cards.map((c) => (
            <li key={c.token}>
              <Link
                to={`/l/${c.token}`}
                className="press flex h-full flex-col gap-3 rounded-[22px] border border-line bg-surface p-4 transition-colors hover:border-line-2 hover:bg-raised"
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold">{c.name}</span>
                    <span className="mt-0.5 block truncate text-[0.8125rem] text-ink-3">
                      {mine ? "" : `by ${c.owner} · `}
                      {plural(c.count, "show")}
                    </span>
                  </span>
                  <Icon name={c.access === "edit" ? "pen" : "list"} size={16} className="mt-1 shrink-0 text-ink-3" />
                </span>
                <span className="flex items-center gap-2.5">
                  <AvatarCircles people={c.members} max={5} size={26} ringClassName="ring-surface" />
                  <span className="truncate text-xs text-ink-3">
                    {c.members.length === 1 ? "Only you so far" : `${c.members.length} people`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FeedRow({ u }: { u: Update }) {
  const what =
    u.status === "finished"
      ? "finished"
      : u.season !== undefined && u.episode
        ? `watched S${u.season} E${u.episode} of`
        : "is watching";
  return (
    <li>
      <Link to={`/show/${u.showId}`} className="press flex items-center gap-3 rounded-[18px] border border-line bg-surface p-2.5 hover:border-line-2 hover:bg-raised">
        {u.posterPath ? (
          <img src={img(u.posterPath, "w92")} alt="" width={40} height={60} loading="lazy" className="h-[60px] w-10 shrink-0 rounded-[8px] object-cover" />
        ) : (
          <span className="h-[60px] w-10 shrink-0 rounded-[8px] bg-raised" aria-hidden />
        )}
        <span className="min-w-0 flex-1 text-sm">
          <span className="line-clamp-2">
            <strong className="font-semibold">{u.who}</strong> <span className="text-ink-2">{what}</span> <strong className="font-semibold">{u.title}</strong>
          </span>
          <span className="mt-0.5 block truncate text-xs text-ink-3">
            {timeAgo(u.at)} · {u.list}
          </span>
        </span>
      </Link>
    </li>
  );
}
