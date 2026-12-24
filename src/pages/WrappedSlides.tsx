import { useMutation, useQuery } from "convex/react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { Icon } from "../components/icons";
import { VerdictIcon } from "../components/Ratings";
import { NumberTicker } from "../components/magicui/number-ticker";
import { cn, img, plural } from "../lib/format";
import { MIN_RATED, persona } from "../lib/persona";
import { renderStory, shareStory } from "../lib/storyImage";
import { goBack, Link } from "../lib/router";
import { BACKDROPS, type Backdrop } from "./WrappedBackdrop";

type Stats = NonNullable<ReturnType<typeof useQuery<typeof api.stats.wrapped>>>;
export type Buddy = NonNullable<ReturnType<typeof useQuery<typeof api.stats.tasteBuddy>>>;
export type Slide = Backdrop & { body: ReactNode };

/** Each line rises in after the one before (CSS, so it replays whenever a slide mounts). `pop` springs it up instead. */
export const In = ({ d = 0, pop, className, children }: { d?: number; pop?: boolean; className?: string; children: ReactNode }) => (
  <div className={cn("wrap-in", pop && "wrap-pop", className)} style={{ "--d": d } as CSSProperties}>
    {children}
  </div>
);
export const Eyebrow = ({ children }: { children: ReactNode }) => <p className="text-[0.8125rem] font-semibold uppercase tracking-[0.14em] opacity-80">{children}</p>;
export const Big = ({ children, className = "text-[clamp(3.5rem,14vw,8rem)]" }: { children: ReactNode; className?: string }) => (
  <p className={cn("text-balance break-words font-display font-bold leading-[0.95] tracking-[-0.045em]", className)}>{children}</p>
);
export const Line = ({ children }: { children: ReactNode }) => <p className="max-w-md text-lg font-medium leading-snug">{children}</p>;

const Poster = ({ path, className }: { path?: string; className?: string }) =>
  path ? (
    <img src={img(path, "w342")} alt="" width={342} height={513} className={cn("aspect-[2/3] rounded-xl object-cover shadow-xl", className)} />
  ) : (
    <span className={cn("block aspect-[2/3] rounded-xl bg-current/15", className)} aria-hidden />
  );

/** A favourite director or creator, over a fan of the titles that earned it. */
const MakerSlide = ({ eyebrow, maker, line }: { eyebrow: string; maker: NonNullable<Stats["director"]>; line: ReactNode }) => (
  <>
    <In><Eyebrow>{eyebrow}</Eyebrow></In>
    <div className="flex pl-2" aria-hidden>
      {maker.shows.map((s, i) => (
        <div key={i} className="wrap-fan -mr-6 w-[clamp(5.5rem,28vw,11rem)]" style={{ "--d": i, "--r": `${(i - (maker.shows.length - 1) / 2) * 9}deg` } as CSSProperties}>
          <Poster path={s.posterPath} className="w-full" />
        </div>
      ))}
    </div>
    <In d={4} pop><Big className="text-[clamp(3rem,12vw,6.5rem)]">{maker.name}</Big></In>
    <In d={5}><Line>{line} Including {maker.shows.map((s) => s.title).join(", ")}.</Line></In>
  </>
);

/** `owner` is set when viewing someone else's shared Wrapped: the copy switches from "you" to their name. `buddy` is only ever the viewer's own. */
export function buildSlides(w: Stats, country: string, owner?: string, buddy?: Buddy | null): Slide[] {
  const your = owner ? `${owner}'s` : "Your";
  const hours = Math.round(w.minutes / 60);
  const days = (w.minutes / 1440).toFixed(1);
  const { emoji, title, line } = persona(w);
  const slides: Slide[] = [
    {
      ...BACKDROPS.intro,
      body: (
        <>
          <In><Eyebrow>Cue Wrapped</Eyebrow></In>
          <In d={1} pop><Big>{your} watching, wrapped.</Big></In>
          <In d={2}><Line>Everything {owner ?? "you"} {owner ? "has" : "have"} tracked on Cue, in a few taps.</Line></In>
          <In d={4}><p className="text-sm font-medium">Tap to continue →</p></In>
        </>
      ),
    },
  ];

  if (w.minutes > 0) {
    slides.push({
      ...BACKDROPS.time,
      body: (
        <>
          <In><Eyebrow>Screen time</Eyebrow></In>
          {w.episodes > 0 ? (
            <>
              <In d={1}><Line>{owner ? `${owner} has watched` : "You've watched"}</Line></In>
              <In d={2} pop><Big className="text-[clamp(4.5rem,24vw,13rem)]"><NumberTicker value={w.episodes} /></Big></In>
              <In d={3}><Big className="text-[clamp(2.5rem,9vw,4.5rem)]">episodes</Big></In>
            </>
          ) : (
            <In d={1} pop><Big><NumberTicker value={w.finishedFilms} /> films</Big></In>
          )}
          <In d={4}>
            <Line>
              That's about <strong>{hours.toLocaleString()} hours</strong>, or {days} days of screen time. Worth it? Absolutely.
            </Line>
          </In>
        </>
      ),
    });
  }

  if (w.mostBinged) {
    const art = img(w.mostBinged.backdropPath, "w1280") ?? img(w.mostBinged.posterPath, "w780");
    slides.push({
      bg: `linear-gradient(to top, #0a0a0f 15%, rgb(10 10 15 / 0.55) 55%, rgb(10 10 15 / 0.2)), ${art ? `url(${art}) center / cover` : "#160a2e"}`,
      ink: "#ffffff",
      body: (
        <>
          <In><Eyebrow>{your} most binged</Eyebrow></In>
          <In d={1} pop><Big className="text-[clamp(2.75rem,10vw,6rem)]">{w.mostBinged.title}</Big></In>
          <In d={2}><Line><strong><NumberTicker value={w.mostBinged.episodes} /> episodes.</strong> {owner ?? "You"} couldn't stop, and nobody blames {owner ? "them" : "you"}.</Line></In>
        </>
      ),
    });
  }

  if (w.topPicks.length >= 3) {
    slides.push({
      ...BACKDROPS.topFive,
      body: (
        <>
          <In><Eyebrow>{your} top {w.topPicks.length}</Eyebrow></In>
          {/* Counts down: the last place comes in first, number one lands last. */}
          <ol className="flex max-w-xl flex-col gap-2.5">
            {w.topPicks.map((s, i) => (
              <li key={i} className="wrap-fan flex items-center gap-4" style={{ "--d": (w.topPicks.length - 1 - i) * 3 } as CSSProperties}>
                <span className={cn("w-[1ch] shrink-0 text-center font-display font-bold tabular-nums", i ? "text-3xl" : "text-6xl")}>{i + 1}</span>
                <Poster path={s.posterPath} className={cn("shrink-0", i ? "w-12" : "w-24")} />
                <span className={cn("min-w-0 break-words font-display font-bold leading-[1.05] tracking-[-0.03em]", i ? "text-xl" : "text-[clamp(1.75rem,7vw,3rem)]")}>
                  {s.title}
                </span>
              </li>
            ))}
          </ol>
        </>
      ),
    });
  }

  if (w.topGenres.length) {
    slides.push({
      ...BACKDROPS.genres,
      body: (
        <>
          <In><Eyebrow>{your} top genres</Eyebrow></In>
          <ol className="flex max-w-2xl flex-col gap-4">
            {w.topGenres.map((g, i) => (
              <In key={g.label} d={i + 1}>
                <li>
                  <span className="flex items-baseline gap-4">
                    <span className="font-display text-4xl font-bold tabular-nums">{i + 1}</span>
                    <span className="font-display text-[clamp(2.5rem,11vw,5rem)] font-bold leading-[1.1] tracking-[-0.035em]">{g.label}</span>
                  </span>
                  <span className="wrap-grow mt-1 block h-3 max-w-2xl rounded-full bg-current" style={{ "--d": i + 1, width: `${(g.count / w.topGenres[0].count) * 100}%` } as CSSProperties} aria-hidden />
                </li>
              </In>
            ))}
          </ol>
          <In d={w.topGenres.length + 1}><Line>
                {w.topGenres[0].label} came up in {w.topGenres[0].count} of {owner ? "their" : "your"} shows
                {w.genreCount > 3 ? `, out of ${w.genreCount} genres in all` : ""}. Very on brand.
              </Line></In>
        </>
      ),
    });
  }

  if (w.director) {
    slides.push({
      ...BACKDROPS.director,
      body: <MakerSlide eyebrow={`${your} favourite director`} maker={w.director} line={`${w.director.count} of their films, watched.`} />,
    });
  }

  if (w.creator) {
    slides.push({
      ...BACKDROPS.creator,
      body: <MakerSlide eyebrow={`${your} favourite creator`} maker={w.creator} line={`The mind behind ${w.creator.count} of ${owner ? "their" : "your"} series.`} />,
    });
  }

  if (w.decade) {
    slides.push({
      ...BACKDROPS.era,
      words: w.decade,
      body: (
        <>
          <In><Eyebrow>{your} era</Eyebrow></In>
          <In d={1}><Line>Most of what {owner ? `${owner} watches` : "you watch"} comes from the</Line></In>
          <In d={2} pop><Big className="text-[clamp(5rem,24vw,14rem)]">{w.decade}</Big></In>
        </>
      ),
    });
  }

  const finished = w.finishedSeries + w.finishedFilms;
  const started = finished + w.watching + w.dropped;
  if (started >= 2) {
    const parts = [
      { label: "Finished", n: finished, color: "#9be38a" },
      { label: "Watching", n: w.watching, color: "#f2b84b" },
      { label: "Dropped", n: w.dropped, color: "#ff8a80" },
    ].filter((p) => p.n > 0);
    slides.push({
      ...BACKDROPS.finished,
      body: (
        <>
          <In><Eyebrow>{your} follow-through</Eyebrow></In>
          <In d={1}><Line>Of the {started} shows {owner ? `${owner} started` : "you started"}, {owner ? "they" : "you"} finished</Line></In>
          <In d={2} pop>
            <Big className="text-[clamp(4.5rem,18vw,9rem)]">
              <NumberTicker value={finished} />
              <span className="text-[0.4em] tracking-normal"> / {started}</span>
            </Big>
          </In>
          <In d={3}><Line>That's {Math.round((finished / started) * 100)}% seen through to the end.</Line></In>
          <In d={4} className="flex max-w-md flex-col gap-2.5">
            <div className="flex h-3 overflow-hidden rounded-full bg-current/15" aria-hidden>
              {parts.map((p) => (
                <span key={p.label} style={{ flexGrow: p.n, background: p.color }} />
              ))}
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
              {parts.map((p) => (
                <span key={p.label} className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
                  {p.n} {p.label.toLowerCase()}
                </span>
              ))}
            </p>
          </In>
          {w.watchingNow.length > 0 && (
            <In d={5} className="flex flex-col gap-2">
              <p className="text-sm font-semibold">On the go right now</p>
              <div className="flex gap-3">
                {w.watchingNow.map((s) => (
                  <div key={s.title} className="min-w-0 max-w-36 flex-1">
                    <Poster path={s.posterPath} className="w-full" />
                    <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug">{s.title}</p>
                  </div>
                ))}
              </div>
            </In>
          )}
        </>
      ),
    });
  }

  // The critic slide needs enough ratings to mean something.
  if (w.rated >= MIN_RATED && w.avgRating !== null) {
    const verdict = w.avgRating >= 8.5 ? "Generous! Sees the best in everything." : w.avgRating >= 7 ? "Fair but warm. Shows want that approval." : w.avgRating >= 5.5 ? "Balanced. Calls it like it is." : "Ruthless. Showrunners fear you.";
    slides.push({
      ...BACKDROPS.critic,
      body: (
        <>
          <In><Eyebrow>{owner ?? "You"}, the critic</Eyebrow></In>
          <In d={1}><Line>Across {plural(w.rated, "rating")}, {owner ? `${owner} gives` : "you give"} on average</Line></In>
          <In d={2} pop><Big className="text-[clamp(5rem,26vw,14rem)]"><NumberTicker value={w.avgRating} decimalPlaces={1} /><span className="text-[0.3em] tracking-normal"> / 10</span></Big></In>
          <In d={3}><Line>{verdict}</Line></In>
        </>
      ),
    });
  }

  if (w.deepCut) {
    slides.push({
      ...BACKDROPS.deepCut,
      body: (
        <>
          <In><Eyebrow>{your} deepest cut</Eyebrow></In>
          <div className="wrap-fan w-[clamp(8rem,36vw,13rem)]" style={{ "--d": 1, "--r": "-5deg" } as CSSProperties}>
            <Poster path={w.deepCut.posterPath} className="w-full" />
          </div>
          <In d={3} pop><Big className="text-[clamp(2.75rem,10vw,6rem)]">{w.deepCut.title}</Big></In>
          <In d={4}><Line>Only {plural(w.deepCut.votes, "person", "people")} rated it on TMDB. {owner ?? "You"} got there before the crowd.</Line></In>
        </>
      ),
    });
  }

  if (w.loves + w.hates > 0) {
    slides.push({
      ...BACKDROPS.reviews,
      body: (
        <>
          <In><Eyebrow>Love it or hate it</Eyebrow></In>
          <In d={1} pop><Big className="text-[clamp(5rem,24vw,12rem)]"><VerdictIcon verdict="love" className="size-[0.8em]" /> {w.loves}</Big></In>
          <In d={2} pop><Big className="text-[clamp(5rem,24vw,12rem)]"><VerdictIcon verdict="hate" className="size-[0.8em]" /> {w.hates}</Big></In>
          <In d={3}>
            <p className="max-w-md text-lg font-medium leading-snug">
              {w.loves >= w.hates ? "More love than hate. The internet could learn from this." : "Those reviews have teeth. We respect it."}
            </p>
          </In>
        </>
      ),
    });
  }

  if (w.services.length) {
    slides.push({
      ...BACKDROPS.services,
      body: (
        <>
          <In><Eyebrow>{your} streaming setup</Eyebrow></In>
          <In d={1}><Line>The services you'd need for {owner ? `${owner}'s` : "your"} lists in {country}:</Line></In>
          <div className="flex flex-col gap-3">
            {w.services.map((s, i) => (
              <In key={s.name} d={i + 2} className="flex items-center gap-4">
                {s.logoPath ? (
                  <img src={img(s.logoPath, "w92")} alt="" width={56} height={56} className="size-14 rounded-[14px] shadow-lg" />
                ) : (
                  <span className="size-14 rounded-[14px] bg-current/15" aria-hidden />
                )}
                <span>
                  <span className="block font-display text-2xl font-semibold">{s.name}</span>
                  <span className="text-sm font-medium">
                    {s.count} of {owner ? "their" : "your"} {s.count === 1 ? "show" : "shows"}
                  </span>
                </span>
              </In>
            ))}
          </div>
        </>
      ),
    });
  }

  if (buddy) {
    const verdict = buddy.match >= 70 ? "You two could share a sofa and never argue over the remote." : buddy.match >= 40 ? "Plenty to talk about, and plenty to recommend each other." : "Nobody on Cue comes closer. Your taste is one of a kind.";
    slides.push({
      ...BACKDROPS.buddy,
      body: (
        <>
          <In><Eyebrow>Your taste buddy</Eyebrow></In>
          <div className="flex font-display text-3xl font-bold text-white" aria-hidden>
            <span className="wrap-meet flex size-36 items-center justify-center rounded-full bg-[#5b2be0]" style={{ "--from": "-60vw" } as CSSProperties}>You</span>
            <span className="wrap-meet -ml-8 flex size-36 items-center justify-center rounded-full bg-[#160a2e]" style={{ "--from": "60vw" } as CSSProperties}>?</span>
          </div>
          <In d={5} pop><Big className="text-[clamp(5rem,24vw,13rem)]"><NumberTicker value={buddy.match} delay={0.8} />%</Big></In>
          <In d={6}>
            <Line>
              match with someone on Cue{buddy.genres.length > 0 && <>, thanks to <strong>{buddy.genres.join(" and ")}</strong></>}. {verdict}
            </Line>
          </In>
          <In d={7}><p className="text-sm font-medium">Who? That stays a secret, for both of you.</p></In>
        </>
      ),
    });
  }

  slides.push({
    ...BACKDROPS.summary,
    body: <Summary w={w} persona={[emoji, title, line]} hours={hours} owner={owner} />,
  });
  return slides;
}

function Summary({ w, persona: [emoji, title, line], hours, owner }: { w: Stats; persona: [string, string, string]; hours: number; owner?: string }) {
  const myLink = useQuery(api.stats.myLink, owner ? "skip" : {});
  const share = useMutation(api.stats.share);
  const unshare = useMutation(api.stats.unshare);
  const [copied, setCopied] = useState(false);
  const [story, setStory] = useState<"idle" | "making" | "shared" | "downloaded" | "failed">("idle");

  // Own Wrapped: get (or make) this user's link, then the share sheet, or copy it where there's none.
  const shareLink = async () => {
    try {
      const url = `${location.origin}/w/${await share({})}`;
      const text = `My Cue Wrapped: I'm a ${title} ${emoji}. ${w.episodes} episodes, about ${hours} hours${w.topGenres[0] ? `, mostly ${w.topGenres[0].label}` : ""}.`;
      if (navigator.share) await navigator.share({ title: "My Cue Wrapped", text, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      // share sheet dismissed
    }
  };

  const tiles = [
    ["Episodes", w.episodes.toLocaleString()],
    ["Hours", hours.toLocaleString()],
    ["Finished", (w.finishedSeries + w.finishedFilms).toLocaleString()],
    ["Top genre", w.topGenres[0]?.label ?? "—"],
  ] satisfies [string, string][];

  // A 1080×1920 image of this card for an Instagram story, via the share sheet (or a download on desktop).
  const shareToStory = async () => {
    setStory("making");
    try {
      const blob = await renderStory({
        emoji,
        title,
        posters: w.topPicks.flatMap((s) => img(s.posterPath, "w500") ?? []).slice(0, 3),
        numbers: tiles.slice(0, 3),
        shows: w.topPicks.map((s) => s.title),
        genres: w.topGenres.map((g) => g.label),
        director: w.director?.name,
      });
      const result = await shareStory(blob);
      setStory(result === "cancelled" ? "idle" : result);
    } catch {
      setStory("failed");
    }
  };
  return (
    <>
      <In><Eyebrow>{owner ? `${owner}'s` : "Your"} watcher personality</Eyebrow></In>
      <In d={1} pop><p className="text-8xl">{emoji}</p></In>
      <In d={2} pop><Big className="text-[clamp(3rem,13vw,7rem)]">{title}</Big></In>
      <In d={3}><Line>{line}</Line></In>
      {/* Concentric: tiles 12px = 20px card − 8px padding. */}
      <In d={4} className="frosted grid max-w-md grid-cols-2 gap-2 rounded-[20px] p-2">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-[12px] bg-black/35 px-3 py-2.5">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-white/80">{label}</p>
            <p className="mt-0.5 truncate font-display text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </In>
      {owner ? (
        <In d={5} className="flex flex-wrap gap-2">
          <Link to="/wrapped" data-no-advance className="press flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#120d24] hover:bg-white/90">
            ✨ Make your own Wrapped
          </Link>
          <Link to="/" data-no-advance className="press frosted flex h-11 items-center rounded-full px-5 text-sm font-semibold hover:bg-white/20">
            Explore Cue
          </Link>
        </In>
      ) : (
        <In d={5} className="flex flex-col items-start gap-2.5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-no-advance
              onClick={shareToStory}
              disabled={story === "making"}
              // Instagram's gradient, with dark text kept off it: white on the deeper end clears 4.5:1.
              className="press flex h-11 items-center gap-2 rounded-full bg-[linear-gradient(45deg,#d1206f_0%,#b0279d_55%,#6a3fd8_100%)] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(176,39,157,0.45)] hover:brightness-110 disabled:opacity-70"
            >
              <InstagramGlyph />
              {story === "making" ? "Making your story…" : "Share to Instagram story"}
            </button>
            <button
              type="button"
              data-no-advance
              onClick={shareLink}
              className="press flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#120d24] hover:bg-white/90"
            >
              <Icon name="share" size={18} />
              {copied ? "Link copied!" : "Share link"}
            </button>
            <button type="button" data-no-advance onClick={() => goBack("/lists")} className="press frosted h-11 rounded-full px-5 text-sm font-semibold hover:bg-white/20">
              Done
            </button>
          </div>
          {story !== "idle" && story !== "making" && (
            <p data-no-advance role="status" className="text-xs text-white">
              {story === "shared"
                ? "Sent. In Instagram, choose Story to post it."
                : story === "downloaded"
                  ? "Image saved. Open Instagram, start a story and pick it from your photos."
                  : "Couldn't make the image. Try again."}
            </p>
          )}
          {myLink && (
            <p data-no-advance className="text-xs text-white/90">
              Anyone with your link can see these stats (not your lists).{" "}
              <button
                type="button"
                onClick={() => {
                  setCopied(false);
                  void unshare({});
                }}
                className="font-semibold text-white underline underline-offset-2"
              >
                Turn link off
              </button>
            </p>
          )}
        </In>
      )}
    </>
  );
}

/** Instagram's camera outline, drawn here rather than loading their logo. */
function InstagramGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
