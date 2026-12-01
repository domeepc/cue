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

export function navigate(to: string, { replace = false } = {}) {
  const url = new URL(to, location.href);
  const samePath = url.pathname === location.pathname;
  history[replace ? "replaceState" : "pushState"]({ inApp: true }, "", to); // lets a back button know it can go back
  notify();
  // A #section link scrolls to it once rendered (a lazy page scrolls itself on mount); other new pages start at the top.
  if (url.hash) requestAnimationFrame(() => document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView());
  else if (!samePath) window.scrollTo(0, 0);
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
