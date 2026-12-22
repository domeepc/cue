import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { useEnsureUser } from "../lib/session";
import { LiquidGlass } from "./LiquidGlass";
import { toast } from "./Toast";
import { cn, errorMessage } from "../lib/format";
import { useListEntry } from "../lib/hooks";
import { navigate } from "../lib/router";
import { Dropdown } from "./Dropdown";
import { Icon } from "./icons";

/** Next to the title: "Add to Watchlist" until the show is on the picked list, and the list picker when there are several. */
export function ListActions({ show, listId, onPick }: { show: Doc<"shows">; listId?: Id<"lists">; onPick: (id: Id<"lists">) => void }) {
  const { isLoading } = useConvexAuth();
  const ensureUser = useEnsureUser();
  const add = useMutation(api.lists.add);
  const removeEntry = useMutation(api.lists.removeEntry);
  const restore = useMutation(api.lists.restore);
  const { lists, mine, activeList, entry } = useListEntry(show, listId);
  const [error, setError] = useState<string>();
  if (isLoading) return null;
  const listName = lists?.find((l) => l._id === activeList)?.name ?? "Watchlist";

  return (
    <div className="flex max-w-full flex-col gap-1.5 sm:items-end">
      <div className="flex max-w-full flex-wrap items-center gap-2 sm:justify-end">
        <button
          type="button"
          // No account needed: an anonymous one is made on first use.
          onClick={() => {
            setError(undefined);
            (entry
              ? removeEntry({ entryId: entry._id }).then((entries) => toast(`Removed from ${listName}`, () => restore({ entries })))
              : ensureUser().then(() => add({ showId: show._id, listId: activeList }))).catch((e) =>
              setError(errorMessage(e)),
            );
          }}
          className={cn(
            "press relative isolate inline-flex h-10 max-w-full items-center gap-2 rounded-full pl-3 pr-4 text-sm font-semibold",
            entry ? "frosted-danger text-danger hover:bg-danger/25" : "frosted-accent text-accent hover:bg-accent/25",
          )}
        >
          <LiquidGlass />
          <Icon name={entry ? "minus" : "add"} size={18} className="shrink-0" />
          <span className="truncate">
            {entry ? "Remove from" : "Add to"} {listName}
          </span>
        </button>
        {lists && lists.length > 1 && (
          <Dropdown
            label="List"
            value={activeList ?? ""}
            onChange={(v) => v && onPick(v as Id<"lists">)}
            options={lists.map((l) => [l._id, `${l.name}${mine.some((e) => e.listId === l._id) ? " ✓" : ""}`] as const)}
            highlight={false}
            glass
          />
        )}
        <SharedListPicker show={show} onError={setError} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Lists friends shared for editing: pick one to add the show to it, or to open it when the show is already there (✓). */
function SharedListPicker({ show, onError }: { show: Doc<"shows">; onError: (message?: string) => void }) {
  const lists = useQuery(api.shared.editable, { showId: show._id });
  const addShow = useMutation(api.shared.addShow);
  if (!lists?.length) return null;
  return (
    <Dropdown
      label="Add to shared list"
      value=""
      text="Shared list"
      onChange={(token) => {
        const list = lists.find((l) => l.token === token);
        if (!list) return;
        onError(undefined);
        if (list.has) navigate(`/l/${list.token}`);
        else addShow({ token: list.token, showId: show._id }).catch((e) => onError(errorMessage(e)));
      }}
      options={[["", "Add to shared list"], ...lists.map((l) => [l.token, `${l.name} · ${l.owner}${l.has ? " ✓" : ""}`] as const)]}
      icon={(v) => (v ? <Icon name="group" size={14} className="text-ink-3" /> : null)}
      highlight={false}
      glass
    />
  );
}
