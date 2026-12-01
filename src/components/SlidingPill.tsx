import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../lib/format";

/**
 * The highlight that glides between options in a pill switcher. Put it inside the group (which must be
 * position: relative), mark the selected button with data-active, and give the buttons position: relative
 * so their labels sit above it. It measures the selected button and moves there; `active` is what changes.
 */
export function SlidingPill({ active, className }: { active: unknown; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [ready, setReady] = useState(false); // no slide on first paint, only between choices

  useLayoutEffect(() => {
    const group = ref.current?.parentElement;
    if (!group) return;
    const measure = () => {
      const el = group.querySelector<HTMLElement>(":scope > [data-active='true']");
      setBox(el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null);
    };
    measure();
    const ro = new ResizeObserver(measure); // fonts loading, chips changing with the type tab
    ro.observe(group);
    return () => ro.disconnect();
  }, [active]);

  useEffect(() => {
    if (!box || ready) return;
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, [box, ready]);

  return (
    <span
      ref={ref}
      aria-hidden
      className={cn(
        "pointer-events-none absolute left-0 top-0",
        ready && "transition-[transform,width,height,opacity] duration-300 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
        !box && "opacity-0",
        className,
      )}
      style={box ? { transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h } : undefined}
    />
  );
}
