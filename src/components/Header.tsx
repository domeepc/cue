import { useAuthActions } from "@convex-dev/auth/react";
import { useAction, useConvex, useConvexAuth, useQuery } from "convex/react";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { useRequireSignIn } from "../App";
import { cn, errorMessage, img } from "../lib/format";
import { useDebounced } from "../lib/hooks";
import { Link, navigate, usePathname, useSearchParam } from "../lib/router";
import { LANGS, langName, setLang, useLangSetting, useT, type Key } from "../lib/i18n";
import { REGIONS, regionName, setRegion, useRegion } from "../lib/region";
import { AvatarCircles } from "./magicui/avatar-circles";
import { DeleteAccountDialog } from "./DeleteAccount";
import { Dropdown } from "./Dropdown";
import { Icon } from "./icons";

const NAV: { to: string; label: Key; account?: true }[] = [
  { to: "/", label: "nav.discover" },
  { to: "/lists", label: "nav.lists" },
  { to: "/shared", label: "nav.shared" },
  { to: "/wrapped", label: "nav.wrapped", account: true }, // real accounts only
];

export function Header() {
  const t = useT();
  const path = usePathname();
  const q = useSearchParam("q");
  const [value, setValue] = useState(q);
  const input = useRef<HTMLInputElement>(null);
  const viewer = useQuery(api.users.viewer);
  const hasAccount = !!viewer && !viewer.anonymous;
  const drawer = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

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
    <>
    <header className="glass sticky top-0 z-30 border-b border-white/[0.06] pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-6 gap-y-3 gutter py-3">
        <Link to="/" className="flex items-center gap-2.5 rounded-lg" aria-label="Cue home">
          <img src="/favicon.svg" alt="" width={28} height={28} className="size-7" />
          <span className="font-display text-xl font-bold tracking-[-0.02em]">Cue</span>
        </Link>

        <nav aria-label="Main" className="hidden gap-1 md:flex">
          {NAV.filter((n) => !("account" in n) || hasAccount).map((n) => {
            const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "press rounded-full px-3.5 py-2 text-sm font-medium",
                  active ? "frosted-dark text-ink" : "text-ink-2 hover:bg-hover hover:text-ink",
                )}
              >
                {t(n.label)}
              </Link>
            );
          })}
        </nav>

        <SearchBox inputRef={input} value={value} onSearch={onSearch} />

        {/* Phones: just the logo, country and account; search lives in the tab bar's drawer. */}
        <div className="ml-auto flex gap-2 md:ml-0">
          <LanguagePicker />
          <RegionPicker />
        </div>
        <Account />
      </div>
    </header>
    {/* Outside the header on purpose: its backdrop-filter would make the header, not the screen, the box that
        position: fixed is relative to, and the bar would stick to the top. */}
    <TabBar path={path} searchOpen={drawerOpen} onSearch={() => {
      // Lock the page behind the drawer, or iOS scrolls it when the keyboard opens and the drawer jumps.
      document.documentElement.style.overflow = "hidden";
      // showModal() focuses the field while the sheet is still sliding up from below, so iOS scrolls to reveal it
      // (worst on the first open). Park the field far above the screen for that moment: the scroll can't go above
      // 0, so iOS doesn't move. Same trick as react-aria's usePreventScroll.
      const field = drawer.current?.querySelector("input");
      if (field) field.style.transform = "translateY(-2000px)";
      drawer.current?.showModal();
      requestAnimationFrame(() => field && (field.style.transform = ""));
      setDrawerOpen(true);
    }} />
    <SearchDrawer
      dialogRef={drawer}
      onClose={() => {
        document.documentElement.style.overflow = "";
        setDrawerOpen(false);
      }}
    />
    </>
  );
}

const TABS = [
  { to: "/", label: "nav.discover", icon: "tv" },
  { to: "search", label: "nav.search", icon: "search" },
  { to: "/lists", label: "nav.lists", icon: "list" },
  { to: "/shared", label: "nav.shared", icon: "group" },
] as const;

/**
 * Phones: an iOS-style floating tab bar. A pill slides under the current tab; Search isn't a page,
 * it opens the search drawer. Pages reserve room for it (see App's spacer).
 */
function TabBar({ path, searchOpen, onSearch }: { path: string; searchOpen: boolean; onSearch: () => void }) {
  const tr = useT();
  const current = searchOpen ? 1 : path === "/" ? 0 : path.startsWith("/lists") ? 2 : path.startsWith("/shared") ? 3 : -1;
  const tab = "press relative z-10 flex h-14 flex-col items-center justify-center gap-1 rounded-full text-[11px] font-medium";
  return (
    <nav
      aria-label="Main"
      className="glass fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-40 mx-auto grid max-w-sm grid-cols-4 rounded-full border border-white/10 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.6)] md:hidden"
    >
      {/* Same height as the tabs inside the 6px padding, so the pill's ends stay concentric with the bar's. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1.5 left-1.5 w-[calc((100%-12px)/4)] rounded-full bg-white/[0.09] ring-1 ring-inset ring-accent/25 shadow-[0_0_14px_rgba(242,184,75,0.12)] transition-[transform,opacity] duration-300 ease-[var(--ease-out-soft)]",
          current < 0 && "opacity-0",
        )}
        style={{ transform: `translateX(${Math.max(current, 0) * 100}%)` }}
      />
      {TABS.map((t, i) =>
        t.to === "search" ? (
          <button
            key={t.to}
            type="button"
            onClick={onSearch}
            aria-haspopup="dialog"
            aria-expanded={searchOpen}
            className={cn(tab, searchOpen ? "text-ink" : "text-ink-3 hover:text-ink")}
          >
            <Icon name={t.icon} size={22} className={cn("transition-colors duration-300", searchOpen && "text-accent")} />
            {tr(t.label)}
          </button>
        ) : (
          <Link key={t.to} to={t.to} aria-current={current === i ? "page" : undefined} className={cn(tab, current === i ? "text-ink" : "text-ink-3 hover:text-ink")}>
            <Icon name={t.icon} size={22} className={cn("transition-colors duration-300", current === i && "text-accent")} />
            {tr(t.label)}
          </Link>
        ),
      )}
    </nav>
  );
}

const SUGGESTIONS = 6;

/**
 * Search field with live suggestions (WAI-ARIA combobox with a listbox popup).
 * Typing also filters the Discover grid; picking a suggestion opens that show directly.
 */
/** Live title matches for what's typed (2+ letters), debounced. `q` is the text the current `shows` match. */
function useSuggestions(value: string, limit: number) {
  const browse = useAction(api.tmdb.browse);
  const query = useDebounced(value.trim(), 200);
  const [results, setResults] = useState<{ q: string; shows: Doc<"shows">[] }>({ q: "", shows: [] });

  useEffect(() => {
    if (query.length < 2) return;
    let live = true;
    // Same request (and server cache entry) as the Discover grid's "Trending" search.
    browse({ mode: "trending", query })
      .then((shows) => live && setResults({ q: query, shows: shows.slice(0, limit) }))
      .catch((e) => live && console.warn("Suggestions failed:", errorMessage(e)));
    return () => {
      live = false;
    };
  }, [browse, query, limit]);

  const typed = value.trim();
  return { shows: typed.length >= 2 ? results.shows : [], q: results.q, loading: typed.length >= 2 && results.q !== typed };
}

function SearchBox({ inputRef, value, onSearch }: { inputRef: RefObject<HTMLInputElement | null>; value: string; onSearch: (v: string) => void }) {
  const t = useT();
  const id = useId();
  const { shows, q } = useSuggestions(value, SUGGESTIONS);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);
  useEffect(() => setActive(-1), [q]); // the old highlight may point past the new list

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
      className="relative hidden h-11 min-w-0 flex-1 basis-60 items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 focus-within:border-accent md:flex"
      onSubmit={(e) => e.preventDefault()}
    >
      <Icon name="search" size={16} className="shrink-0 text-ink-3" />
      <label htmlFor="q" className="sr-only">
        {t("search.placeholder")}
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
        placeholder={t("search.placeholder")}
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
                <Highlight text={s.title} query={q} />
                <span className="block text-xs text-ink-3">
                  {s.type === "tv" ? t("type.series") : t("type.film")}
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

/**
 * Phones: search as an iOS-style half-height sheet from the bottom (a native <dialog>, so focus stays inside and
 * Esc or the back gesture closes it). Results show as you type; Enter or "See all" opens the full grid.
 */
function SearchDrawer({ dialogRef, onClose }: { dialogRef: RefObject<HTMLDialogElement | null>; onClose: () => void }) {
  const t = useT();
  const [value, setValue] = useState("");
  const { shows, q, loading } = useSuggestions(value, 12);
  const typed = value.trim();

  // Slide down before closing. The native close() is instant, so play the .closing animation first.
  const close = () => {
    const d = dialogRef.current;
    if (!d?.open || d.classList.contains("closing")) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return d.close();
    const done = (e: AnimationEvent) => {
      if (e.target !== d) return; // ignore animations bubbling up from inside the sheet
      d.removeEventListener("animationend", done);
      d.classList.remove("closing");
      d.close();
    };
    d.addEventListener("animationend", done);
    d.classList.add("closing");
  };

  const seeAll = () => {
    navigate(`/?q=${encodeURIComponent(typed)}`);
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Search"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault(); // Esc / back gesture: animate out like Cancel does
        close();
      }}
      onClick={(e) => e.target === e.currentTarget && close()} // tap on the dimmed backdrop
      className="search-sheet md:hidden"
    >
      <div className="flex h-full flex-col">
        <span aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line-2" />
        <form
          role="search"
          className="flex shrink-0 items-center gap-2 px-4 pb-3 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (typed) seeAll();
          }}
        >
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-raised px-3.5 focus-within:border-accent">
            <Icon name="search" size={16} className="shrink-0 text-ink-3" />
            <span className="sr-only">{t("search.placeholder")}</span>
            <input
              type="search"
              autoFocus
              value={value}
              maxLength={100}
              autoComplete="off"
              enterKeyHint="search"
              onChange={(e) => setValue(e.target.value)}
              placeholder={t("search.drawerPlaceholder")}
              className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
              style={{ outline: "none" }}
            />
          </label>
          <button type="button" onClick={close} className="press h-11 shrink-0 px-2 text-[15px] font-medium text-accent">
            Cancel
          </button>
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-[calc(env(safe-area-inset-bottom)+16px)]" aria-live="polite">
          {typed.length < 2 ? (
            <p className="px-3 pt-6 text-center text-sm text-ink-3">{t("search.hint")}</p>
          ) : shows.length === 0 ? (
            <p className="px-3 pt-6 text-center text-sm text-ink-3">{loading ? t("search.searching") : t("search.none", { q: typed })}</p>
          ) : (
            <>
              <ul className={cn("flex flex-col transition-opacity", loading && "opacity-60")}>
                {shows.map((s) => (
                  <li key={s._id}>
                    <Link to={`/show/${s._id}`} onClick={close} className="press flex items-center gap-3 rounded-2xl px-2 py-2 hover:bg-hover">
                      {s.posterPath ? (
                        <img src={img(s.posterPath, "w92")} alt="" width={40} height={60} loading="lazy" className="h-[60px] w-10 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <span className="h-[60px] w-10 shrink-0 rounded-lg bg-raised" aria-hidden />
                      )}
                      <span className="min-w-0 flex-1">
                        <Highlight text={s.title} query={q} />
                        <span className="block text-xs text-ink-3">
                          {s.type === "tv" ? t("type.series") : t("type.film")}
                          {s.year && ` · ${s.year}`}
                        </span>
                      </span>
                      {s.rating > 0 && (
                        <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-ink-2">
                          <Icon name="star" size={12} className="text-accent" />
                          {s.rating.toFixed(1)}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={seeAll} className="press mx-2 mt-2 flex h-12 w-[calc(100%-1rem)] items-center justify-center rounded-xl border border-line-2 text-sm font-semibold hover:bg-hover hover:border-accent/40">
                See all results for “{typed}”
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

/** Title with the typed text in bold, e.g. "the **off**ice". */
export function Highlight({ text, query }: { text: string; query: string }) {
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
  const t = useT();
  const region = useRegion();
  return (
    <Dropdown
      label={t("region.label")}
      value={region}
      onChange={(v) => v && setRegion(v)}
      options={REGION_OPTIONS}
      text={region}
      icon={Flag}
      highlight={false}
      glass
    />
  );
}

/** UI language. Optional: English by default, or follow the country picked above. Saved in this browser. */
function LanguagePicker() {
  const t = useT();
  const setting = useLangSetting();
  const options = [["auto", t("lang.auto")] as const, ...LANGS.map((c) => [c, langName(c)] as const)];
  return (
    <Dropdown
      label={t("lang.label")}
      value={setting}
      onChange={(v) => v && setLang(v)}
      options={options}
      text={setting === "auto" ? "Auto" : setting.toUpperCase()}
      highlight={false}
      glass
    />
  );
}

/** Sign in, or sign out for real accounts. */
function Account() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const viewer = useQuery(api.users.viewer);
  const requireSignIn = useRequireSignIn();
  if (isLoading) return <span className="size-10 rounded-full bg-surface" aria-hidden />;
  // An anonymous session isn't an account: signing out of it would lose the lists, so offer sign-in instead.
  return isAuthenticated && viewer && !viewer.anonymous ? (
    <AccountMenu name={viewer.name ?? "You"} />
  ) : (
    <button
      type="button"
      onClick={() => requireSignIn()}
      // The one amber glass button in the bar, so it stands out from the dark glass around it.
      className="press frosted-accent flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-accent hover:bg-[rgb(130_88_12/0.7)]"
    >
      <Icon name="user" size={18} />
      Sign in
    </button>
  );
}

/** Avatar button with a small menu: sign out, delete account. A disclosure, not role="menu", so Tab works normally. */
function AccountMenu({ name }: { name: string }) {
  const { signOut } = useAuthActions();
  const root = useRef<HTMLDivElement>(null);
  const confirmDelete = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const convex = useConvex();
  const [exporting, setExporting] = useState<"busy" | "failed">();
  // A copy of everything Cue stores about you (GDPR) as a readable page; the print dialog saves it as a PDF.
  const download = async () => {
    // Open the tab inside the click, or popup blockers stop it once the data has loaded.
    const tab = window.open("", "_blank");
    if (!tab) return setExporting("failed");
    tab.document.title = "Preparing your Cue data…";
    setExporting("busy");
    try {
      const [data, { dataReportHtml }] = await Promise.all([convex.query(api.users.exportData, {}), import("../lib/dataReport")]);
      tab.document.open();
      tab.document.write(dataReportHtml(data));
      tab.document.close();
      tab.focus();
      tab.print();
      setExporting(undefined);
    } catch {
      tab.close();
      setExporting("failed");
    }
  };

  const item = "press flex h-10 w-full items-center gap-2.5 rounded-[calc(16px-6px-1px)] px-3 text-sm hover:bg-hover";
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={`Account: ${name}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="press flex size-10 items-center justify-center rounded-full"
      >
        <AvatarCircles people={[{ name }]} size={36} ringClassName="ring-transparent" />
      </button>
      <AnimatePresence>
      {open && (
        // Same open/close motion as Dropdown's list.
        <m.div
          initial={{ opacity: 0, y: -6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.97, transition: { duration: 0.12 } }}
          transition={{ type: "spring", bounce: 0, duration: 0.25 }}
          style={{ transformOrigin: "top right" }}
          className="panel absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-line p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
        >
          <p className="truncate px-3 pb-1.5 pt-1 text-xs text-ink-3">{name}</p>
          <button type="button" onClick={() => void signOut()} className={cn(item, "text-ink")}>
            <Icon name="logout" size={18} />
            Sign out
          </button>
          <button type="button" onClick={() => void download()} disabled={exporting === "busy"} className={cn(item, "text-ink disabled:opacity-60")}>
            <Icon name="download" size={18} />
            {exporting === "busy" ? "Preparing…" : exporting === "failed" ? "Failed. Try again" : "My data (PDF)"}
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              confirmDelete.current?.showModal();
            }}
            className={cn(item, "text-danger")}
          >
            <Icon name="trash" size={18} />
            Delete account
          </button>
        </m.div>
      )}
      </AnimatePresence>
      <DeleteAccountDialog dialog={confirmDelete} />
    </div>
  );
}
