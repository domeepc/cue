import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from "react";

// Three routes don't justify a router dependency: History API + useSyncExternalStore.
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("popstate", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("popstate", cb);
  };
}

// Back and forward return to where the page was scrolled. The browser can't do it itself: pages render after
// their data arrives, so it would scroll before the page is tall enough.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
let restoring = 0;
const stopRestoring = () => cancelAnimationFrame(restoring);
addEventListener("popstate", () => {
  // A plain #section link (Legal's contents, the skip link) also fires popstate, with no state of ours: leave that
  // scroll to the browser, or the restore below would pull the page back to the top.
  if (history.state === null && location.hash) return;
  const y = history.state?.scroll ?? 0;
  const until = Date.now() + 2000;
  const step = () => {
    scrollTo(0, y);
    if (Math.abs(scrollY - y) > 1 && Date.now() < until) restoring = requestAnimationFrame(step);
  };
  stopRestoring();
  restoring = requestAnimationFrame(step);
});
// The person scrolling takes over from a restore still waiting for the page to load.
for (const e of ["wheel", "touchstart", "keydown"]) addEventListener(e, stopRestoring, { passive: true });

export function navigate(to: string, { replace = false, keepFocus = false } = {}) {
  const url = new URL(to, location.href);
  const samePath = url.pathname === location.pathname;
  if (!replace) history.replaceState({ ...history.state, scroll: scrollY }, "");
  history[replace ? "replaceState" : "pushState"]({ inApp: true }, "", to); // lets a back button know it can go back
  notify();
  // A #section link scrolls to it once rendered (a lazy page scrolls itself on mount); other new pages start at the top.
  if (url.hash) requestAnimationFrame(() => document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView());
  else if (!samePath) {
    window.scrollTo(0, 0);
    if (keepFocus) return;
    // Tell keyboard and screen-reader users the page changed: focus the new page's <main>.
    // shortcut: a lazy page still loading after one frame isn't focused; upgrade by focusing from the page on mount.
    requestAnimationFrame(() => {
      const main = document.getElementById("main");
      main?.setAttribute("tabindex", "-1");
      main?.focus({ preventScroll: true });
    });
  }
}

export const usePathname = () => useSyncExternalStore(subscribe, () => location.pathname);
export const useSearchParam = (key: string) =>
  useSyncExternalStore(subscribe, () => new URLSearchParams(location.search).get(key) ?? "");

/** Back within the app when there is history to go back to, else to `fallback` (e.g. a shared link opened fresh). */
export const goBack = (fallback = "/") => (history.state?.inApp ? history.back() : navigate(fallback));

/** Sets or clears query params on the current page without adding a history entry. */
export function setSearchParams(patch: Record<string, string | undefined>) {
  const p = new URLSearchParams(location.search);
  for (const [k, val] of Object.entries(patch)) val ? p.set(k, val) : p.delete(k);
  const s = p.toString();
  navigate(`${location.pathname}${s ? `?${s}` : ""}`, { replace: true });
}

export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    // Let the browser handle new-tab clicks and modified clicks.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handle} {...rest} />;
}
