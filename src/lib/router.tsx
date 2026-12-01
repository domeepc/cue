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
  const samePath = new URL(to, location.href).pathname === location.pathname;
  history[replace ? "replaceState" : "pushState"](null, "", to);
  if (!samePath) window.scrollTo(0, 0);
  notify();
}

export const usePathname = () => useSyncExternalStore(subscribe, () => location.pathname);
export const useSearchParam = (key: string) =>
  useSyncExternalStore(subscribe, () => new URLSearchParams(location.search).get(key) ?? "");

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
