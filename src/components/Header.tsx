import { useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { cn } from "../lib/format";
import { Link, navigate, usePathname, useSearchParam } from "../lib/router";
import { Account } from "./AccountMenu";
import { RegionPicker } from "./RegionPicker";
import { SearchBox, SearchDrawer } from "./Search";
import { Icon } from "./icons";

const NAV = [
  { to: "/", label: "Discover" },
  { to: "/lists", label: "My lists" },
  { to: "/shared", label: "Shared" },
  { to: "/wrapped", label: "Wrapped", account: true }, // real accounts only
];

export function Header() {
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
    // Typing on another page opens Discover; the cursor has to stay in the box.
    navigate(`/${s ? `?${s}` : ""}`, { replace: path === "/", keepFocus: true });
  };

  return (
    <>
    <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
      {/* The glass is its own layer: a backdrop-filter on the header itself would stop the menus inside it from blurring the page. */}
      <div aria-hidden className="glass absolute inset-0 -z-10 border-b border-white/[0.06]" />
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-3 sm:gap-x-6 gap-y-3 gutter py-3">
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
                {n.label}
              </Link>
            );
          })}
        </nav>

        <SearchBox inputRef={input} value={value} onSearch={onSearch} />

        {/* Phones: just the logo, country and account; search lives in the tab bar's drawer. */}
        <div className="ml-auto md:ml-0">
          <RegionPicker />
        </div>
        <Account />
      </div>
    </header>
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
  { to: "/", label: "Discover", icon: "tv" },
  { to: "search", label: "Search", icon: "search" },
  { to: "/lists", label: "My lists", icon: "list" },
  { to: "/shared", label: "Shared", icon: "group" },
] as const;

/**
 * Phones: an iOS-style floating tab bar. A pill slides under the current tab; Search isn't a page,
 * it opens the search drawer. Pages reserve room for it (see App's spacer).
 */
function TabBar({ path, searchOpen, onSearch }: { path: string; searchOpen: boolean; onSearch: () => void }) {
  const current = searchOpen ? 1 : path === "/" ? 0 : path.startsWith("/lists") ? 2 : path.startsWith("/shared") ? 3 : -1;
  const tab = "press relative z-10 flex h-14 flex-col items-center justify-center gap-1 rounded-full text-[0.6875rem] font-medium";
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
            {t.label}
          </button>
        ) : (
          <Link key={t.to} to={t.to} aria-current={current === i ? "page" : undefined} className={cn(tab, current === i ? "text-ink" : "text-ink-3 hover:text-ink")}>
            <Icon name={t.icon} size={22} className={cn("transition-colors duration-300", current === i && "text-accent")} />
            {t.label}
          </Link>
        ),
      )}
    </nav>
  );
}
