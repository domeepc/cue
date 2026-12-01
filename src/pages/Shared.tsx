import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import { useRequireSignIn } from "../App";
import { Icon } from "../components/icons";
import { BlurFade } from "../components/magicui/blur-fade";
import { cn, errorMessage, posterSrcSet, STATUS_LABEL } from "../lib/format";
import { Link, navigate } from "../lib/router";

/** What a friend sees when opening a shared link. Works without an account. */
export function Shared({ token }: { token: string }) {
  const data = useQuery(api.shared.view, { token });
  const { isAuthenticated } = useConvexAuth();
  const requireSignIn = useRequireSignIn();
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
      <main id="main" className="mx-auto max-w-[1360px] px-4 py-24 sm:px-8">
        <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">This link no longer works</h1>
        <p className="mt-3 max-w-md text-ink-2">The owner may have reset it or made the list private. Ask them for a new link.</p>
        <Link to="/" className="press mt-8 inline-flex h-12 items-center rounded-xl bg-accent px-6 font-semibold text-bg">
          Discover shows
        </Link>
      </main>
    );
  }

  const act = async (fn: () => Promise<unknown>, why: string) => {
    if (!isAuthenticated) return requireSignIn(why);
    setError(undefined);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <main id="main" className="mx-auto max-w-[1360px] px-4 pb-20 pt-10 sm:px-8 sm:pt-14">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-accent">Shared by {data.owner}</p>
          <h1 className="font-display text-[clamp(2.5rem,5vw,4rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance">{data.name}</h1>
          <p className="mt-3 text-ink-2">
            {data.entries.length} show{data.entries.length === 1 ? "" : "s"}
          </p>
        </div>
        {data.isOwner ? (
          <Link to="/lists" className="press flex h-12 items-center gap-2 rounded-xl border border-line-2 px-5 text-sm font-semibold hover:bg-hover">
            <Icon name="pen" size={18} /> This is your list. Manage it
          </Link>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={data.following}
              onClick={() => act(() => (data.following ? unfollow({ token }) : follow({ token })), "Sign in to follow this list.")}
              className={cn(
                "press flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-semibold",
                data.following ? "border border-line-2 text-ink hover:bg-hover" : "bg-ink text-bg",
              )}
            >
              <Icon name={data.following ? "check" : "group"} size={18} />
              {data.following ? "Following" : "Follow"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                act(async () => {
                  setSaving(true);
                  try {
                    await saveCopy({ token });
                    navigate("/lists");
                  } finally {
                    setSaving(false);
                  }
                }, "Sign in to save a copy of this list.")
              }
              className="press flex h-12 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-bg disabled:opacity-60"
            >
              <Icon name="copy" size={18} /> {saving ? "Saving…" : "Save a copy"}
            </button>
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="mb-6 text-sm text-danger">
          {error}
        </p>
      )}

      {data.entries.length === 0 ? (
        <p className="rounded-3xl border border-line bg-surface p-8 text-ink-2">This list is empty for now.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] sm:gap-x-5">
          {data.entries.map((e, i) => {
            const srcSet = posterSrcSet(e.show.posterPath);
            const perSeason = e.show.seasons?.[(e.season ?? 1) - 1];
            return (
              <li key={e.key}>
                <BlurFade delay={Math.min(i * 0.03, 0.3)} blur="0px" offset={10} direction="up" inView>
                  <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-raised ring-1 ring-white/[0.06]">
                    {srcSet ? (
                      <img
                        srcSet={srcSet}
                        sizes="(min-width: 640px) 200px, 45vw"
                        src={srcSet.split(" ")[0]}
                        alt=""
                        width={342}
                        height={513}
                        loading={i < 6 ? "eager" : "lazy"}
                        decoding="async"
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="flex size-full items-end p-4 font-display text-xl font-semibold">{e.show.title}</span>
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md">
                      {STATUS_LABEL[e.status]}
                    </span>
                  </div>
                  <h2 className="mt-2.5 truncate text-sm font-semibold">{e.show.title}</h2>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-3">
                    <Icon name="star" size={12} className="text-accent" />
                    <span className="font-semibold text-ink">{e.show.rating ? e.show.rating.toFixed(1) : "–"}</span>
                    {e.show.year && <span>· {e.show.year}</span>}
                    {"myRating" in e && e.myRating && <span>· rated {e.myRating}</span>}
                  </p>
                  {e.status === "watching" && e.show.type === "tv" && e.season !== undefined && (
                    <p className="mt-1 text-xs text-ink-2">
                      S{e.season} · E{e.episode}
                      {perSeason ? ` of ${perSeason}` : ""}
                    </p>
                  )}
                </BlurFade>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
