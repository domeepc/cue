import { useAction } from "convex/react";
import { useEffect, useId, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from "react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { cn, errorMessage, img } from "../lib/format";
import { sharedBrowse } from "../lib/browse";
import { useDebounced } from "../lib/hooks";
import { Link, navigate } from "../lib/router";
import { Highlight } from "./Highlight";
import { Icon } from "./icons";

const SUGGESTIONS = 6;

/**
 * Search field with live suggestions (WAI-ARIA combobox with a listbox popup).
 * Typing also filters the Discover grid; picking a suggestion opens that show directly.
 */
/** Live title matches for what's typed (2+ letters), debounced. `q` is the text the current `shows` match. */
function useSuggestions(value: string, limit: number) {
  const browse = useAction(api.tmdb.browse);
  const query = useDebounced(value.trim(), 250);
  const [results, setResults] = useState<{ q: string; shows: Doc<"shows">[] }>({ q: "", shows: [] });

  useEffect(() => {
    if (query.length < 2) return;
    let live = true;
    // Same request (and server cache entry) as the Discover grid's "Trending" search.
    sharedBrowse(browse, { mode: "trending", query })
      .then((shows) => live && setResults({ q: query, shows: shows.slice(0, limit) }))
      .catch((e) => live && console.warn("Suggestions failed:", errorMessage(e)));
    return () => {
      live = false;
    };
  }, [browse, query, limit]);

  const typed = value.trim();
  return { shows: typed.length >= 2 ? results.shows : [], q: results.q, loading: typed.length >= 2 && results.q !== typed };
}

export function SearchBox({ inputRef, value, onSearch }: { inputRef: RefObject<HTMLInputElement | null>; value: string; onSearch: (v: string) => void }) {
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
        className="h-full min-w-0 flex-1 bg-transparent text-[0.9375rem] text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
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

/**
 * Phones: search as an iOS-style half-height sheet from the bottom (a native <dialog>, so focus stays inside and
 * Esc or the back gesture closes it). Results show as you type; Enter or "See all" opens the full grid.
 */
export function SearchDrawer({ dialogRef, onClose }: { dialogRef: RefObject<HTMLDialogElement | null>; onClose: () => void }) {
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
            <span className="sr-only">Search shows and films</span>
            <input
              type="search"
              autoFocus
              value={value}
              maxLength={100}
              autoComplete="off"
              enterKeyHint="search"
              onChange={(e) => setValue(e.target.value)}
              placeholder="Shows and films"
              className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
              style={{ outline: "none" }}
            />
          </label>
          <button type="button" onClick={close} className="press h-11 shrink-0 px-2 text-[0.9375rem] font-medium text-accent">
            Cancel
          </button>
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-[calc(env(safe-area-inset-bottom)+16px)]" aria-live="polite">
          {typed.length < 2 ? (
            <p className="px-3 pt-6 text-center text-sm text-ink-3">Type a title, like “The Bear” or “Dune”.</p>
          ) : shows.length === 0 ? (
            <p className="px-3 pt-6 text-center text-sm text-ink-3">{loading ? "Searching…" : `Nothing found for “${typed}”.`}</p>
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
