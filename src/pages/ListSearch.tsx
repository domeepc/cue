import { useId, useState, type KeyboardEvent } from "react";
import type { Doc } from "../../convex/_generated/dataModel";
import { Highlight } from "../components/Highlight";
import { Icon } from "../components/icons";
import { cn } from "../lib/format";

/** Filters the open list by title, with this list's matching titles as arrow-key suggestions (same pattern as the header search). */
export function ListSearch({ value, onChange, entries }: { value: string; onChange: (v: string) => void; entries: { _id: string; show: Doc<"shows"> | null }[] }) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);
  const q = value.trim().toLowerCase();
  const titles = q
    ? [...new Set(entries.flatMap((e) => (e.show ? [e.show.title] : [])))].filter((t) => t.toLowerCase().includes(q) && t.toLowerCase() !== q).slice(0, 6)
    : [];
  const open = focused && !dismissed && titles.length > 0;
  const pick = (title: string) => {
    onChange(title);
    setDismissed(true);
    setActive(-1);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!titles.length) return;
      e.preventDefault();
      setDismissed(false);
      const last = titles.length - 1;
      setActive((a) => (e.key === "ArrowDown" ? (a >= last ? 0 : a + 1) : a <= 0 ? last : a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && active >= 0) pick(titles[active]);
      else setDismissed(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (open) setDismissed(true);
      else onChange("");
    }
  };

  return (
    <div className="relative flex h-11 w-full items-center gap-2.5 rounded-xl border border-line-2 bg-sunk px-3.5 focus-within:border-accent sm:w-64">
      <Icon name="search" size={16} className="shrink-0 text-ink-3" />
      <label htmlFor={`${id}-q`} className="sr-only">
        Search this list
      </label>
      <input
        id={`${id}-q`}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        value={value}
        maxLength={100}
        autoComplete="off"
        onChange={(e) => {
          onChange(e.target.value);
          setDismissed(false);
          setActive(-1);
        }}
        onKeyDown={onKey}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Search this list"
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
        style={{ outline: "none" }}
      />
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Titles in this list"
          className="panel absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
        >
          {titles.map((t, i) => (
            <li
              key={t}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              onPointerDown={(e) => e.preventDefault()} // keep focus in the field until the click lands
              onPointerEnter={() => setActive(i)}
              onClick={() => pick(t)}
              className={cn("flex min-h-10 cursor-pointer items-center rounded-[calc(16px-6px-1px)] px-3", i === active && "bg-hover")}
            >
              <Highlight text={t} query={value.trim()} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
