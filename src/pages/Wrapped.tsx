import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { Icon } from "../components/icons";
import { VerdictIcon } from "../components/Ratings";
import { NumberTicker } from "../components/magicui/number-ticker";
import { useRequireSignIn } from "../App";
import { img, plural } from "../lib/format";
import { useMediaQuery } from "../lib/hooks";
import { MIN_RATED, persona } from "../lib/persona";
import { renderStory, shareStory } from "../lib/storyImage";
import { regionName, useRegion } from "../lib/region";
import { goBack, Link } from "../lib/router";

type Stats = NonNullable<ReturnType<typeof useQuery<typeof api.stats.wrapped>>>;
type Slide = { bg: string; body: ReactNode };

const SLIDE_MS = 6500;

/** Each line rises in after the one before (CSS, so it replays whenever a slide mounts). */
const In = ({ d = 0, className, children }: { d?: number; className?: string; children: ReactNode }) => (
  <div className={`wrap-in ${className ?? ""}`} style={{ "--d": d } as CSSProperties}>
    {children}
  </div>
);
const Eyebrow = ({ children }: { children: ReactNode }) => <p className="text-[0.8125rem] font-semibold uppercase tracking-[0.14em] text-white/70">{children}</p>;
const Big = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <p className={`font-display text-[clamp(3.5rem,14vw,8rem)] font-bold leading-[0.95] tracking-[-0.045em] ${className}`}>{children}</p>
);
const Line = ({ children }: { children: ReactNode }) => <p className="max-w-md text-lg leading-snug text-white/85">{children}</p>;

/** `owner` is set when viewing someone else's shared Wrapped: the copy switches from "you" to their name. */
function buildSlides(w: Stats, country: string, owner?: string): Slide[] {
  const your = owner ? `${owner}'s` : "Your";
  const hours = Math.round(w.minutes / 60);
  const days = (w.minutes / 1440).toFixed(1);
  const { emoji, title, line } = persona(w);
  const slides: Slide[] = [
    {
      bg: "radial-gradient(120% 80% at 20% 10%, #6d3df5 0%, transparent 60%), radial-gradient(90% 70% at 90% 90%, #f2b84b 0%, transparent 55%), #120d24",
      body: (
        <>
          <In><Eyebrow>Cue Wrapped</Eyebrow></In>
          <In d={1}><Big>{your} watching, wrapped.</Big></In>
          <In d={2}><Line>Everything {owner ?? "you"} {owner ? "has" : "have"} tracked on Cue, in a few taps.</Line></In>
          <In d={4}><p className="text-sm text-white/60">Tap to continue →</p></In>
        </>
      ),
    },
  ];

  if (w.minutes > 0) {
    slides.push({
      bg: "radial-gradient(100% 70% at 80% 0%, #ff7a45 0%, transparent 60%), radial-gradient(90% 60% at 0% 100%, #e23b6d 0%, transparent 60%), #2a0d18",
      body: (
        <>
          <In><Eyebrow>Screen time</Eyebrow></In>
          {w.episodes > 0 ? (
            <>
              <In d={1}><Line>{owner ? `${owner} has watched` : "You've watched"}</Line></In>
              <In d={2}><Big><NumberTicker value={w.episodes} /> episodes</Big></In>
            </>
          ) : (
            <In d={1}><Big><NumberTicker value={w.finishedFilms} /> films</Big></In>
          )}
          <In d={3}>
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
      bg: `linear-gradient(to top, #0a0a0f 15%, rgb(10 10 15 / 0.55) 55%, rgb(10 10 15 / 0.2)), ${art ? `url(${art}) center / cover` : "#1a1030"}`,
      body: (
        <>
          <In><Eyebrow>{your} most binged</Eyebrow></In>
          <In d={1}><Big className="text-[clamp(2.75rem,10vw,6rem)]">{w.mostBinged.title}</Big></In>
          <In d={2}><Line><strong><NumberTicker value={w.mostBinged.episodes} /> episodes.</strong> {owner ?? "You"} couldn't stop, and nobody blames {owner ? "them" : "you"}.</Line></In>
        </>
      ),
    });
  }

  if (w.topGenres.length) {
    slides.push({
      bg: "radial-gradient(110% 80% at 0% 0%, #19c3a6 0%, transparent 55%), radial-gradient(90% 70% at 100% 100%, #3d6df5 0%, transparent 60%), #071a22",
      body: (
        <>
          <In><Eyebrow>{your} top genres</Eyebrow></In>
          <ol className="flex flex-col gap-2">
            {w.topGenres.map((g, i) => (
              <In key={g.label} d={i + 1}>
                <li className="flex items-baseline gap-4">
                  <span className="font-display text-5xl font-bold text-white/40 tabular-nums">{i + 1}</span>
                  <span className="font-display text-[clamp(2.5rem,9vw,4.5rem)] font-bold leading-[1.1] tracking-[-0.035em]">{g.label}</span>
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

  if (w.decade) {
    slides.push({
      bg: "radial-gradient(120% 90% at 50% 0%, #ff4fa3 0%, transparent 55%), radial-gradient(80% 60% at 50% 110%, #ffb547 0%, transparent 60%), #2b0b26",
      body: (
        <>
          <In><Eyebrow>{your} era</Eyebrow></In>
          <In d={1}><Line>Most of what {owner ? `${owner} watches` : "you watch"} comes from the</Line></In>
          <In d={2}><Big className="text-[clamp(5rem,22vw,12rem)]">{w.decade}</Big></In>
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
      bg: "radial-gradient(110% 80% at 0% 0%, #1f8f5f 0%, transparent 55%), radial-gradient(90% 70% at 100% 100%, #f2b84b 0%, transparent 60%), #0b1a12",
      body: (
        <>
          <In><Eyebrow>{your} follow-through</Eyebrow></In>
          <In d={1}><Line>Of the {started} shows {owner ? `${owner} started` : "you started"}, {owner ? "they" : "you"} finished</Line></In>
          <In d={2}>
            <Big>
              <NumberTicker value={finished} />
              <span className="text-[0.4em] text-white/60"> / {started}</span>
            </Big>
          </In>
          <In d={3}><Line>That's {Math.round((finished / started) * 100)}% seen through to the end.</Line></In>
          <In d={4} className="flex max-w-md flex-col gap-2.5">
            <div className="flex h-3 overflow-hidden rounded-full bg-white/15" aria-hidden>
              {parts.map((p) => (
                <span key={p.label} style={{ flexGrow: p.n, background: p.color }} />
              ))}
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/85">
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
              <p className="text-sm font-semibold text-white/75">On the go right now</p>
              <div className="flex gap-3">
                {w.watchingNow.map((s) => (
                  <div key={s.title} className="min-w-0 max-w-36 flex-1">
                    {s.posterPath ? (
                      <img src={img(s.posterPath, "w342")} alt="" width={144} height={216} className="aspect-[2/3] w-full rounded-xl object-cover shadow-lg" />
                    ) : (
                      <span className="block aspect-[2/3] w-full rounded-xl bg-white/15" aria-hidden />
                    )}
                    <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug text-white/85">{s.title}</p>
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
      bg: "radial-gradient(100% 80% at 100% 0%, #f2b84b 0%, transparent 55%), radial-gradient(90% 70% at 0% 100%, #a64bf2 0%, transparent 60%), #1c1208",
      body: (
        <>
          <In><Eyebrow>{owner ?? "You"}, the critic</Eyebrow></In>
          <In d={1}><Line>Across {plural(w.rated, "rating")}, {owner ? `${owner} gives` : "you give"} on average</Line></In>
          <In d={2}><Big><NumberTicker value={w.avgRating} decimalPlaces={1} /><span className="text-[0.4em] text-white/60"> / 10</span></Big></In>
          <In d={3}><Line>{verdict}</Line></In>
          {w.topPicks.length > 0 && (
            <In d={4} className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-white/75">Top pick{w.topPicks.length === 1 ? "" : "s"}</p>
              <div className="flex gap-3">
                {w.topPicks.map((s) => (
                  <div key={s.title} className="w-24 sm:w-28">
                    {s.posterPath ? (
                      <img src={img(s.posterPath, "w185")} alt="" width={112} height={168} className="aspect-[2/3] w-full rounded-xl object-cover shadow-lg" />
                    ) : (
                      <span className="block aspect-[2/3] w-full rounded-xl bg-white/15" aria-hidden />
                    )}
                    <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug text-white/85">{s.title}</p>
                    <p className="text-xs text-white/60">{s.rating}/10</p>
                  </div>
                ))}
              </div>
            </In>
          )}
        </>
      ),
    });
  }

  if (w.loves + w.hates > 0) {
    slides.push({
      bg: "linear-gradient(135deg, #f2b84b 0%, #f2b84b 49.9%, #ff6b6b 50.1%, #ff6b6b 100%)",
      body: (
        <div className="flex flex-col gap-5 text-[#1a1208]">
          <In><p className="text-[0.8125rem] font-semibold uppercase tracking-[0.14em] text-black/60">Love it or hate it</p></In>
          <In d={1}><Big><VerdictIcon verdict="love" className="size-[0.8em]" /> {w.loves}</Big></In>
          <In d={2}><Big><VerdictIcon verdict="hate" className="size-[0.8em]" /> {w.hates}</Big></In>
          <In d={3}>
            <p className="max-w-md text-lg font-medium leading-snug">
              {w.loves >= w.hates ? "More love than hate. The internet could learn from this." : "Those reviews have teeth. We respect it."}
            </p>
          </In>
        </div>
      ),
    });
  }

  if (w.services.length) {
    slides.push({
      bg: "radial-gradient(110% 80% at 100% 0%, #3d8bf5 0%, transparent 55%), radial-gradient(90% 70% at 0% 100%, #19c37a 0%, transparent 60%), #08131f",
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
                  <span className="size-14 rounded-[14px] bg-white/15" aria-hidden />
                )}
                <span>
                  <span className="block font-display text-2xl font-semibold">{s.name}</span>
                  <span className="text-sm text-white/70">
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

  slides.push({
    bg: "radial-gradient(120% 80% at 50% 0%, #6d3df5 0%, transparent 55%), radial-gradient(100% 70% at 50% 110%, #f2b84b 0%, transparent 60%), #120d24",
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
  ] as const;

  // A 1080×1920 image of this card for an Instagram story, via the share sheet (or a download on desktop).
  const shareToStory = async () => {
    setStory("making");
    try {
      const blob = await renderStory({
        emoji,
        title,
        line,
        tiles: [...tiles],
        genres: w.topGenres.map((g) => g.label),
        poster: img(w.mostBinged?.posterPath ?? w.topPicks[0]?.posterPath, "w342"),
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
      <In d={1}><p className="text-7xl">{emoji}</p></In>
      <In d={2}><Big className="text-[clamp(3rem,12vw,6.5rem)]">{title}</Big></In>
      <In d={3}><Line>{line}</Line></In>
      {/* Concentric: tiles 12px = 20px card − 8px padding. */}
      <In d={4} className="frosted grid max-w-md grid-cols-2 gap-2 rounded-[20px] p-2">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-[12px] bg-black/25 px-3 py-2.5">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-white/60">{label}</p>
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
            <p data-no-advance role="status" className="text-xs text-white/85">
              {story === "shared"
                ? "Sent. In Instagram, choose Story to post it."
                : story === "downloaded"
                  ? "Image saved. Open Instagram, start a story and pick it from your photos."
                  : "Couldn't make the image. Try again."}
            </p>
          )}
          {myLink && (
            <p data-no-advance className="text-xs text-white/70">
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

/** Cue Wrapped: Spotify-Wrapped-style story slides of the viewer's stats. Tap/arrows to move, hold to pause, Esc to close. */
export function Wrapped({ token }: { token?: string }) {
  const region = useRegion();
  const own = useQuery(api.stats.wrapped, token ? "skip" : { region });
  const other = useQuery(api.stats.shared, token ? { token, region } : "skip");
  // undefined = loading, null = nothing to show (signed out, or a dead link)
  const w = token ? (other === undefined ? undefined : (other?.stats ?? null)) : own;
  const owner = other?.name;
  const requireSignIn = useRequireSignIn();
  const exit = () => goBack(token ? "/" : "/lists");
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const pressedAt = useRef(0);

  const slides: Slide[] | null =
    w === undefined
      ? null
      : token && w === null
        ? [
            {
              bg: "radial-gradient(120% 80% at 20% 10%, #6d3df5 0%, transparent 60%), #120d24",
              body: (
                <>
                  <In><Eyebrow>Cue Wrapped</Eyebrow></In>
                  <In d={1}><Big className="text-[clamp(3rem,12vw,6rem)]">This link is switched off.</Big></In>
                  <In d={2}><Line>Its owner stopped sharing it, or it was copied wrong.</Line></In>
                  <In d={3}>
                    <Link to="/wrapped" data-no-advance className="press inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#120d24]">
                      ✨ See your own Wrapped
                    </Link>
                  </In>
                </>
              ),
            },
          ]
        : w === null
        ? [
            {
              bg: "radial-gradient(120% 80% at 20% 10%, #6d3df5 0%, transparent 60%), radial-gradient(90% 70% at 90% 90%, #f2b84b 0%, transparent 55%), #120d24",
              body: (
                <>
                  <In><Eyebrow>Cue Wrapped</Eyebrow></In>
                  <In d={1}><Big className="text-[clamp(3rem,12vw,6rem)]">Sign in to see your Wrapped.</Big></In>
                  <In d={2}><Line>Wrapped is for Cue accounts. Lists you've made without one come with you when you sign up.</Line></In>
                  <In d={3}>
                    <button
                      type="button"
                      data-no-advance
                      onClick={() => requireSignIn("Sign in or create a free account to see your Cue Wrapped.")}
                      className="press inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#120d24]"
                    >
                      Sign in
                    </button>
                  </In>
                </>
              ),
            },
          ]
        : w.tracked === 0
        ? [
            {
              bg: "radial-gradient(120% 80% at 20% 10%, #6d3df5 0%, transparent 60%), #120d24",
              body: (
                <>
                  <In><Eyebrow>Cue Wrapped</Eyebrow></In>
                  <In d={1}><Big className="text-[clamp(3rem,12vw,6rem)]">Nothing to wrap yet.</Big></In>
                  <In d={2}><Line>Add a few shows to a list and track what you watch. Your stats will be waiting.</Line></In>
                  <In d={3}>
                    <Link to="/" data-no-advance className="press inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#120d24]">
                      Find something to watch
                    </Link>
                  </In>
                </>
              ),
            },
          ]
        : buildSlides(w, regionName(region), owner);
  const count = slides?.length ?? 0;
  const last = index >= count - 1;
  const go = (d: 1 | -1) => setIndex((i) => Math.min(Math.max(i + d, 0), Math.max(count - 1, 0)));

  // Page behind stays put; Esc closes, arrows/space move.
  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") exit();
      else if (e.key === "ArrowRight" || e.key === " ") (e.preventDefault(), go(1));
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  // Auto-advance like stories, unless held, on the last slide, or with reduced motion (then it's tap-only).
  useEffect(() => {
    if (!slides || held || last || reduce) return;
    const t = setTimeout(() => go(1), SLIDE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, held, last, reduce, count]);

  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-no-advance]")) return;
    pressedAt.current = e.timeStamp;
    setHeld(true);
  };
  const onUp = (e: PointerEvent) => {
    if (!held) return;
    setHeld(false);
    if (e.timeStamp - pressedAt.current > 300) return; // that was a hold-to-pause, not a tap
    const r = e.currentTarget.getBoundingClientRect();
    go(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
  };

  const slide = slides?.[index];
  return (
    <main id="main" className="fixed inset-0 z-50 overflow-hidden bg-[#0a0a0f] text-white" aria-roledescription="stories" aria-label={owner ? `${owner}'s Cue Wrapped` : "Cue Wrapped"}>
      {slide && <div key={`bg${index}`} className="wrap-bg absolute inset-0" style={{ background: slide.bg }} aria-hidden />}

      {/* Story progress: done, current (fills over SLIDE_MS, pauses while held) and upcoming. */}
      <div className="absolute inset-x-0 top-0 z-10 flex gap-1.5 gutter pt-[calc(env(safe-area-inset-top)+12px)]">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
            <span
              key={i === index ? `on${index}` : i}
              className="block h-full origin-left rounded-full bg-white"
              style={
                i < index || (i === index && (last || reduce))
                  ? undefined
                  : i === index
                    ? { animation: `story-fill ${SLIDE_MS}ms linear forwards`, animationPlayState: held ? "paused" : "running" }
                    : { transform: "scaleX(0)" }
              }
            />
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={exit}
        aria-label="Close Wrapped"
        className="press absolute right-[max(1rem,env(safe-area-inset-right))] top-[calc(env(safe-area-inset-top)+24px)] z-10 flex size-11 items-center justify-center frosted rounded-full hover:bg-white/20 sm:right-[max(2rem,env(safe-area-inset-right))]"
      >
        <Icon name="close" size={22} />
      </button>

      <section
        key={index}
        aria-live="polite"
        aria-label={`Slide ${index + 1} of ${count}`}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => setHeld(false)}
        className="relative flex h-full touch-manipulation select-none flex-col justify-center-safe gap-5 overflow-y-auto px-6 pb-[calc(env(safe-area-inset-bottom)+76px)] pt-24 sm:px-16 lg:px-24"
      >
        {slide ? slide.body : <p className="text-center text-white/60">Wrapping things up…</p>}
      </section>

      {/* Keyboard and screen-reader users get real buttons; taps use the left/right of the slide. */}
      <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+16px)] right-[max(1rem,env(safe-area-inset-right))] z-10 flex gap-2 sm:right-[max(2rem,env(safe-area-inset-right))]">
        <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous" className="press flex size-11 items-center justify-center frosted rounded-full hover:bg-white/20 disabled:opacity-30">
          <Icon name="chevronDown" size={20} className="rotate-90" />
        </button>
        <button type="button" onClick={() => go(1)} disabled={last} aria-label="Next" className="press flex size-11 items-center justify-center frosted rounded-full hover:bg-white/20 disabled:opacity-30">
          <Icon name="chevronDown" size={20} className="-rotate-90" />
        </button>
      </div>
    </main>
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
