import { useMutation, useQuery } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";

/** The signed-in user's entries grouped by show. Empty when signed out. */
export function useEntriesByShow() {
  const entries = useQuery(api.lists.myEntries);
  return useMemo(() => {
    const map = new Map<Id<"shows">, Doc<"entries">[]>();
    for (const e of entries ?? []) map.set(e.showId, [...(map.get(e.showId) ?? []), e]);
    return map;
  }, [entries]);
}

/** The user's entries after a lists.update: the change goes on every entry for the show, as the server does it. */
export function applyUpdate(all: Doc<"entries">[], { entryId, rating, ...patch }: FunctionArgs<typeof api.lists.update>) {
  const showId = all.find((e) => e._id === entryId)?.showId;
  const next = {
    ...patch,
    ...(patch.status === "want" ? { season: 1, episode: 0 } : {}),
    ...(rating !== undefined ? { rating: rating ?? undefined } : {}),
  };
  return all.map((e) => (e.showId === showId ? { ...e, ...next } : e));
}

/** lists.update, shown at once. The server's answer then replaces it (e.g. a finished series' last place), or takes it back on an error. */
export function useUpdateEntry() {
  const update = useMutation(api.lists.update);
  return useMemo(
    () =>
      update.withOptimisticUpdate((store, args) => {
        const all = store.getQuery(api.lists.myEntries, {});
        if (all) store.setQuery(api.lists.myEntries, {}, applyUpdate(all, args));
      }),
    [update],
  );
}

/** For a row that scrolls sideways: whether there's more to the left or right, a scroll for its arrows, and a mask that fades those edges.
 *  `rest` is a short fade (px) for an edge with nothing more, so a glow there ends softly. */
export function useRowScroll<T extends HTMLElement>(rest = 0) {
  const row = useRef<T>(null);
  const [left, setLeft] = useState(false);
  const [right, setRight] = useState(false);
  const update = useCallback(() => {
    const el = row.current;
    if (!el) return;
    setLeft(el.scrollLeft > 4);
    setRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);
  useLayoutEffect(update); // the content can change on any render; booleans make repeat calls free
  useEffect(() => {
    if (!row.current) return;
    const ro = new ResizeObserver(update);
    ro.observe(row.current);
    return () => ro.disconnect();
  }, [update]);
  const scroll = (dir: 1 | -1) =>
    row.current?.scrollBy({
      left: dir * row.current.clientWidth * 0.6,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  const maskImage = `linear-gradient(to right, transparent, black ${left ? 56 : rest}px, black calc(100% - ${right ? 56 : rest}px), transparent)`;
  return { row, left, right, update, scroll, maskImage };
}

/** The browser tab's title while the page is shown. Nothing yet (still loading) leaves it as it was. */
export function useTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return;
    const before = document.title;
    document.title = title;
    return () => void (document.title = before);
  }, [title]);
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return matches;
}

export function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const onConnectivity = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};
/** False while the device has no connection. */
export const useOnline = () => useSyncExternalStore(onConnectivity, () => navigator.onLine);

/** Which list this show is being tracked in (the picked one, else the first that has it, else the first list). */
export function useListEntry(show: Doc<"shows">, listId?: Id<"lists">) {
  const lists = useQuery(api.lists.mine);
  const mine = useEntriesByShow().get(show._id) ?? [];
  const activeList = listId ?? mine[0]?.listId ?? lists?.[0]?._id;
  return { lists, mine, activeList, entry: mine.find((e) => e.listId === activeList) };
}
