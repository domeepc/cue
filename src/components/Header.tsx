import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { useRequireSignIn } from "../App";
import { cn } from "../lib/format";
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

  // Keep the box in sync with back/forward navigation.
  useEffect(() => setValue(q), [q]);

  // "/" focuses search, like the hint in the field says.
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

        <nav aria-label="Main" className="flex gap-1">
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

        <form role="search" className="order-last flex h-11 min-w-0 basis-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 focus-within:border-accent md:order-none md:flex-1 md:basis-60" onSubmit={(e) => e.preventDefault()}>
          <Icon name="search" size={16} className="shrink-0 text-ink-3" />
          <label htmlFor="q" className="sr-only">
            Search shows and films
          </label>
          <input
            ref={input}
            id="q"
            type="search"
            value={value}
            maxLength={100}
            autoComplete="off"
            enterKeyHint="search"
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search shows and films"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
            style={{ outline: "none" }}
          />
          <kbd className="hidden rounded-md border border-line-2 px-1.5 py-0.5 font-sans text-xs text-ink-3 md:inline">/</kbd>
        </form>

        <div className="ml-auto md:ml-0">
          <RegionPicker />
        </div>
        <Account />
      </div>
    </header>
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

function Account() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signOut } = useAuthActions();
  const requireSignIn = useRequireSignIn();
  if (isLoading) return <span className="size-11 rounded-full bg-surface" aria-hidden />;
  return isAuthenticated ? (
    <button
      type="button"
      onClick={() => void signOut()}
      className="press flex h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm font-medium text-ink-2 hover:bg-hover hover:text-ink"
    >
      <Icon name="logout" size={18} />
      <span className="hidden sm:inline">Sign out</span>
      <span className="sr-only sm:hidden">Sign out</span>
    </button>
  ) : (
    <button
      type="button"
      onClick={() => requireSignIn()}
      className="press flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-bg hover:bg-white"
    >
      <Icon name="user" size={18} />
      Sign in
    </button>
  );
}
