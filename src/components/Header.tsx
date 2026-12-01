import { useAuthActions } from "@convex-dev/auth/react";
import { AnimatePresence, m } from "motion/react";
import { useAction, useConvexAuth, useQuery } from "convex/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { useRequireSignIn } from "../App";
import { cn, errorMessage, img } from "../lib/format";
import { useDebounced } from "../lib/hooks";
import { Link, navigate, usePathname, useSearchParam } from "../lib/router";
import { REGIONS, regionName, setRegion, useRegion } from "../lib/region";
import { Dropdown } from "./Dropdown";
import { Icon } from "./icons";

const NAV = [
  { to: "/", label: "Discover" },
  { to: "/lists", label: "My lists" },
];

export function Header() {
  const path = usePathname();
  const q = useSearchParam("q");
  const [value, setValue] = useState(q);
  const input = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuSettled, setMenuSettled] = useState(false); // overflow is only hidden while the panel animates

  // The phone menu closes when the page changes (a link was used) or on Esc.
  useEffect(() => setMenuOpen(false), [path]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Keep the box in sync with back/forward navigation.
  useEffect(() => setValue(q), [q]);

  // "/" jumps to search, a common web shortcut.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onSearch = (v: string) => {
    setValue(v);
    // On Discover keep the type and filters; from other pages start fresh.
    const p = new URLSearchParams(path === "/" ? location.search : "");
    v.trim() ? p.set("q", v) : p.delete("q");
    const s = p.toString();
    navigate(`/${s ? `?${s}` : ""}`, { replace: path === "/" });
  };

  return (
    <header className="glass sticky top-0 z-30 border-b border-white/[0.06] pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 rounded-lg" aria-label="Cue home">
          <img src="/favicon.svg" alt="" width={28} height={28} className="size-7" />
          <span className="font-display text-xl font-bold tracking-[-0.02em]">Cue</span>
        </Link>

        <nav aria-label="Main" className="hidden gap-1 md:flex">
          {NAV.map((n) => {
            const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "press rounded-full px-3.5 py-2 text-sm font-medium",
                  active ? "bg-hover text-ink" : "text-ink-2 hover:bg-hover hover:text-ink",
                )}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <SearchBox inputRef={input} value={value} onSearch={onSearch} />

        <div className="hidden md:block">
          <RegionPicker />
        </div>
        <div className="hidden md:block">
          <Account />
        </div>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((o) => !o)}
          className="press ml-auto flex size-11 items-center justify-center rounded-xl border border-line text-ink hover:bg-hover md:hidden"
        >
          <svg viewBox="0 0 24 24" width={22} height={22} aria-hidden>
            {/* Two bars morph into an X: both paths are "move, line, move, line", so the points interpolate. */}
            <m.path
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              initial={false}
              animate={{ d: menuOpen ? "M6 6L18 18M6 18L18 6" : "M4 9L20 9M4 15L20 15" }}
              transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
            />
          </svg>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {menuOpen && (
          <m.div
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: "spring", bounce: 0, duration: 0.3 }}
            onAnimationStart={() => setMenuSettled(false)}
            onAnimationComplete={() => setMenuSettled(true)}
            // Clipping is needed for the height animation, but once open the country list must be able to spill out.
            className={cn("border-t border-white/[0.06] md:hidden", menuSettled ? "overflow-visible" : "overflow-hidden")}
          >
            <div className="flex flex-col gap-4 px-4 pb-5 pt-3">
              <nav aria-label="Main">
                <ul className="flex flex-col gap-1">
                  {[...NAV, { to: "/legal", label: "Terms & privacy" }].map((n) => {
                    const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
                    return (
                      <li key={n.to}>
                        <Link
                          to={n.to}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setMenuOpen(false)}
                          className={cn(
                            "press flex h-12 items-center rounded-xl px-3 text-base font-medium",
                            active ? "bg-hover text-ink" : "text-ink-2 hover:bg-hover hover:text-ink",
                          )}
                        >
                          {n.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface py-1.5 pl-4 pr-1.5">
                <span className="text-sm text-ink-2">Country for where to watch</span>
                <RegionPicker />
              </div>
              <Account wide />
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}

const SUGGESTIONS = 6;

/**
 * Search field with live suggestions (WAI-ARIA combobox with a listbox popup).
 * Typing also filters the Discover grid; picking a suggestion opens that show directly.
 */
function SearchBox({ inputRef, value, onSearch }: { inputRef: RefObject<HTMLInputElement | null>; value: string; onSearch: (v: string) => void }) {
  const id = useId();
  const browse = useAction(api.tmdb.browse);
  const query = useDebounced(value.trim(), 200);
  const [results, setResults] = useState<{ q: string; shows: Doc<"shows">[] }>({ q: "", shows: [] });
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (query.length < 2) return;
    let live = true;
    // Same request (and server cache entry) as the Discover grid's "Trending" search.
    browse({ mode: "trending", query })
      .then((shows) => {
        if (!live) return;
        setResults({ q: query, shows: shows.slice(0, SUGGESTIONS) });
        setActive(-1); // the old highlight may point past the new list
      })
      .catch((e) => live && console.warn("Suggestions failed:", errorMessage(e)));
    return () => {
      live = false;
    };
  }, [browse, query]);

  const shows = value.trim().length >= 2 ? results.shows : [];
  const open = focused && !dismissed && shows.length > 0;
  const pick = (show: Doc<"shows">) => {
    setDismissed(true);
    inputRef.current?.blur();
    navigate(`/show/${show._id}`);
  };

  const onKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!shows.length) return;
      e.preventDefault();
      setDismissed(false);
      const last = shows.length - 1;
      setActive((a) => (e.key === "ArrowDown" ? (a >= last ? 0 : a + 1) : a <= 0 ? last : a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && active >= 0) pick(shows[active]);
      else setDismissed(true); // plain Enter: keep the grid of results, hide the popup
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setDismissed(true);
    }
  };

  return (
    <form
      role="search"
      className="relative order-last flex h-11 min-w-0 basis-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 focus-within:border-accent md:order-none md:flex-1 md:basis-60"
      onSubmit={(e) => e.preventDefault()}
    >
      <Icon name="search" size={16} className="shrink-0 text-ink-3" />
      <label htmlFor="q" className="sr-only">
        Search shows and films
      </label>
      <input
        ref={inputRef}
        id="q"
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        value={value}
        maxLength={100}
        autoComplete="off"
        enterKeyHint="search"
        onChange={(e) => {
          onSearch(e.target.value);
          setDismissed(false);
          setActive(-1);
        }}
        onKeyDown={onKey}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Search shows and films"
        className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
        style={{ outline: "none" }}
      />

      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Suggestions"
          className="panel absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-line p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
        >
          {shows.map((s, i) => (
            <li
              key={s._id}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              onPointerDown={(e) => e.preventDefault()} // keep focus in the field until the click lands
              onPointerEnter={() => setActive(i)}
              onClick={() => pick(s)}
              className={cn("flex cursor-pointer items-center gap-3 rounded-[calc(16px-6px-1px)] px-2 py-1.5", i === active && "bg-hover")}
            >
              {s.posterPath ? (
                <img src={img(s.posterPath, "w92")} alt="" width={32} height={48} loading="lazy" className="h-12 w-8 shrink-0 rounded-[calc(16px-6px-1px-6px)] object-cover" />
              ) : (
                <span className="h-12 w-8 shrink-0 rounded-[calc(16px-6px-1px-6px)] bg-raised" aria-hidden />
              )}
              <span className="min-w-0 flex-1">
                <Highlight text={s.title} query={results.q} />
                <span className="block text-xs text-ink-3">
                  {s.type === "tv" ? "Series" : "Film"}
                  {s.year && ` · ${s.year}`}
                </span>
              </span>
              {s.rating > 0 && (
                <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-ink-2">
                  <Icon name="star" size={12} className="text-accent" />
                  {s.rating.toFixed(1)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

/** Title with the typed text in bold, e.g. "the **off**ice". */
function Highlight({ text, query }: { text: string; query: string }) {
  const at = text.toLowerCase().indexOf(query.toLowerCase());
  if (!query || at < 0) return <span className="block truncate text-sm text-ink-2">{text}</span>;
  return (
    <span className="block truncate text-sm text-ink-2">
      {text.slice(0, at)}
      <strong className="font-semibold text-ink">{text.slice(at, at + query.length)}</strong>
      {text.slice(at + query.length)}
    </span>
  );
}

const REGION_OPTIONS = REGIONS.map((c) => [c, regionName(c)] as const).sort((a, b) => a[1].localeCompare(b[1]));
// SVG flags from public/flags: flag emoji don't render in every browser (Brave, Chrome on Windows).
const Flag = (code: string) => (
  <img src={`/flags/${code}.svg`} alt="" width={20} height={14} loading="lazy" decoding="async" className="h-3.5 w-5 shrink-0 rounded-[3px] object-cover ring-1 ring-white/15" />
);

/** Country for "where to watch". Saved in this browser. */
function RegionPicker() {
  const region = useRegion();
  return (
    <Dropdown
      label="Country for where to watch"
      value={region}
      onChange={(v) => v && setRegion(v)}
      options={REGION_OPTIONS}
      text={region}
      icon={Flag}
      highlight={false}
    />
  );
}

/** Sign in, or sign out for real accounts. `wide` fills the phone menu's width. */
function Account({ wide = false }: { wide?: boolean }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const viewer = useQuery(api.users.viewer);
  const { signOut } = useAuthActions();
  const requireSignIn = useRequireSignIn();
  if (isLoading) return <span className="size-11 rounded-full bg-surface" aria-hidden />;
  // An anonymous session isn't an account: signing out of it would lose the lists, so offer sign-in instead.
  return isAuthenticated && viewer && !viewer.anonymous ? (
    <button
      type="button"
      onClick={() => void signOut()}
      className={cn(
        "press flex h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm font-medium text-ink-2 hover:bg-hover hover:text-ink",
        wide && "w-full justify-center",
      )}
    >
      <Icon name="logout" size={18} />
      Sign out
    </button>
  ) : (
    <button
      type="button"
      onClick={() => requireSignIn()}
      className={cn(
        "press flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-bg hover:bg-white",
        wide && "w-full justify-center",
      )}
    >
      <Icon name="user" size={18} />
      Sign in
    </button>
  );
}
