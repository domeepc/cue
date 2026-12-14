import { useQuery } from "convex/react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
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
