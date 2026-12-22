import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../lib/format";
import { Icon } from "./icons";

export type DropdownOption = readonly [value: string | number, label: string];

/**
 * Select-only combobox (WAI-ARIA APG pattern): focus stays on the button, arrows/Home/End move,
 * typing jumps to a match, Enter/Space pick, Esc/Tab/outside click close.
 * By default the first option is the "unset" one and any other choice tints the button.
 */
export function Dropdown({
  label,
  value,
  onChange,
  options,
  text,
  highlight,
  icon,
  glass = false,
}: {
  label: string;
  value: string;
  onChange: (v: string | undefined) => void;
  options: readonly DropdownOption[];
  /** Button text instead of the selected option's label. */
  text?: string;
  /** Tint the button as "filter on"; defaults to any choice but the first. */
  highlight?: boolean;
  /** Decoration before each option's label (and the button's), e.g. a flag. */
  icon?: (value: string) => ReactNode;
  /** Dark frosted glass button, for sitting on artwork. */
  glass?: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const pop = usePopMotion();
  const [active, setActive] = useState(0);
  const [alignRight, setAlignRight] = useState(false);
  const typed = useRef({ text: "", at: 0 });
  const selected = Math.max(0, options.findIndex(([v]) => String(v) === value));
  const tinted = highlight ?? selected > 0;

  // Keep the highlighted option visible by scrolling the list itself. (scrollIntoView would also scroll
  // every ancestor, which shifted the phone menu around the country picker.)
  useEffect(() => {
    const list = menu.current;
    const option = open ? document.getElementById(`${id}-${active}`) : null;
    if (!list || !option) return;
    const pad = 6; // the list's padding
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop - pad;
    else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight + pad;
    }
  }, [open, active, id]);

  // Flip to the right edge when the menu would run off a narrow screen.
  useLayoutEffect(() => {
    if (!open || !root.current || !menu.current) return;
    setAlignRight(root.current.getBoundingClientRect().left + menu.current.offsetWidth > window.innerWidth - 16);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const show = () => {
    setActive(selected);
    setOpen(true);
  };
  const pick = (i: number) => {
    setOpen(false);
    if (i !== selected) onChange(String(options[i][0]) || undefined);
  };

  const onKey = (e: KeyboardEvent) => {
    const last = options.length - 1;
    // Type-ahead: letters typed within 700 ms build one search ("cr" → Croatia). Leading emoji is ignored.
    if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const t = typed.current;
      t.text = (e.timeStamp - t.at > 700 ? "" : t.text) + e.key.toLowerCase();
      t.at = e.timeStamp;
      const i = options.findIndex(([, l]) => l.replace(/^[^\p{L}\p{N}]+/u, "").toLowerCase().startsWith(t.text));
      if (i >= 0) {
        if (!open) setOpen(true);
        setActive(i);
      }
      return;
    }
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    const move: Record<string, number> = { ArrowDown: Math.min(active + 1, last), ArrowUp: Math.max(active - 1, 0), Home: 0, End: last };
    if (e.key in move) {
      e.preventDefault();
      setActive(move[e.key]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div ref={root} className="relative max-w-full">
      <span id={`${id}-label`} className="sr-only">
        {label}
      </span>
      <button
        type="button"
        role="combobox"
        aria-labelledby={`${id}-label`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        className={cn(
          "press flex h-10 max-w-full items-center gap-1.5 rounded-full border pl-4 pr-3 text-sm font-medium",
          glass
            ? "frosted-dark border-transparent text-ink hover:bg-black/75"
            : tinted
              ? "border-accent/50 bg-accent/10 text-ink"
              : "border-line-2 text-ink-2 hover:border-accent/40 hover:bg-hover hover:text-ink",
          open && (glass ? "bg-black/75" : "bg-hover text-ink"),
        )}
      >
        {icon?.(String(options[selected][0]))}
        <span className="truncate">{text ?? options[selected][1]}</span>
        <Icon name="chevronDown" size={16} className={cn("shrink-0 transition-transform duration-200", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open && (
          <m.ul
            ref={menu}
            id={`${id}-list`}
            role="listbox"
            aria-labelledby={`${id}-label`}
            {...pop}
            style={{ transformOrigin: alignRight ? "top right" : "top left" }}
            className={cn(
              "panel absolute top-full z-30 mt-2 max-h-80 w-max min-w-full max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-2xl border border-line p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.5)]",
              alignRight ? "right-0" : "left-0",
            )}
          >
            {options.map(([v, l], i) => (
              <li
                key={v}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === selected}
                onPointerDown={(e) => e.preventDefault()} // keep focus on the button
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(i)}
                className={cn(
                  "flex h-10 cursor-pointer items-center justify-between gap-6 rounded-[calc(16px-6px-1px)] px-3 text-sm",
                  i === active ? "bg-hover text-ink" : "text-ink-2",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {icon?.(String(v))}
                  <span className="truncate">{l}</span>
                </span>
                {i === selected && <Icon name="check" size={16} className="shrink-0 text-accent" />}
              </li>
            ))}
          </m.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Open/close motion for popover menus (this list, the account menu). A transform string, not Motion's y/scale
 * shorthands (CSS variables, main thread), so it runs on the compositor. Motion's reducedMotion="user" only skips the
 * shorthands, so reduced motion is handled here: the fade stays, the movement goes.
 */
export function usePopMotion() {
  const reduce = useReducedMotion();
  const t = (y: number, s: number) => (reduce ? "none" : `translateY(${y}px) scale(${s})`);
  return {
    initial: { opacity: 0, transform: t(-6, 0.97) },
    animate: { opacity: 1, transform: t(0, 1) },
    exit: { opacity: 0, transform: t(-6, 0.97), transition: { duration: 0.12 } },
    transition: { type: "spring", bounce: 0, duration: 0.25 } as const,
  };
}
