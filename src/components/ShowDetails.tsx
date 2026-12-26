import { useAction, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { LiquidGlass } from "./LiquidGlass";
import { cn, errorMessage, img, localToday, posterSrcSet, releaseNote, showMeta } from "../lib/format";
import { useMediaQuery, useTitle } from "../lib/hooks";
import { useRegion } from "../lib/region";
import { goBack, Link } from "../lib/router";
import { Icon } from "./icons";
import { Episodes } from "./Episodes";
import { ListActions } from "./ListActions";
import { ShowExtras } from "./ShowExtras";
import { Progress } from "./ShowProgress";
import { Providers } from "./ShowProviders";
import { RatingDial, Reviews } from "./Ratings";
import { checkLimit } from "./UsageLimit";

/** The show page: rating, where to watch in the viewer's country, and the user's progress. `id` is the raw URL segment. */
export function ShowDetails({ id }: { id: string }) {
  const show = useQuery(api.tmdb.show, { id });
  const refresh = useAction(api.tmdb.refresh);
  const [refreshError, setRefreshError] = useState<string>();
  const [listId, setListId] = useState<Id<"lists">>(); // picked in the header, used by "Your progress"
  const showId = show?._id;
  const region = useRegion();
  const wide = useMediaQuery("(min-width: 40rem)"); // sm

  const [attempt, setAttempt] = useState(0); // bumped by "Try again"
  useEffect(() => {
    if (!showId) return;
    setRefreshError(undefined);
    refresh({ id: showId, region }).catch((e) => {
      setRefreshError(errorMessage(e));
      void checkLimit();
    });
  }, [showId, region, refresh, attempt]);

  useTitle(show && `${show.title} · Cue`);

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
            {/* The text starts 52vw down. 80% there keeps the amber line at 4.5:1 or more even over a white image. */}
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 -z-10 h-[calc(52vw+18rem)] bg-[linear-gradient(to_bottom,transparent_calc(52vw-6rem),color-mix(in_srgb,var(--color-bg)_80%,transparent)_52vw,var(--color-bg)_100%)] sm:hidden"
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
            {poster && wide && ( // not just hidden by CSS: phones would still download it
              <img
                srcSet={poster}
                sizes="(min-width: 640px) 240px, 160px"
                src={poster.split(" ")[0]}
                alt=""
                width={342}
                height={513}
                fetchPriority="high"
                className="aspect-[2/3] w-60 shrink-0 rounded-2xl object-cover shadow-[0_24px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/10"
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

      <ShowExtras show={show} />

      <Reviews show={show} />
    </main>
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
