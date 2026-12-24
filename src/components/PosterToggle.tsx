import { m } from "motion/react";
import { useState } from "react";
import { cn } from "../lib/format";

// Plus, check and X share one shape (two strokes, same number of points), so the path morphs between them.
const PLUS = "M12 5L12 19M5 12L19 12";
const CHECK = "M5 12.5L9.5 17M9.5 17L19 7";
const X = "M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5";

const KINDS = {
  add: {
    icon: PLUS,
    on: "bg-accent text-bg ring-1 ring-accent",
    off: "frosted text-white group-hover/add:bg-accent group-hover/add:text-bg group-hover/add:ring-accent group-hover/add:shadow-[0_0_18px_rgba(242,184,75,0.55)]",
  },
  watched: {
    icon: CHECK,
    on: "bg-done text-bg ring-1 ring-done shadow-[0_0_16px_rgba(155,227,138,0.45)]",
    // Darker than .frosted-dark's 60% so the white tick holds 7:1 even on a white poster.
    off: "frosted-dark bg-[rgb(12_12_16/0.8)] text-white group-hover/add:bg-done group-hover/add:text-bg group-hover/add:shadow-[0_0_18px_rgba(155,227,138,0.55)]",
  },
};

/** The round button on a poster. Once on, its check turns into a red X on hover: "click to take it back". */
export function PosterToggle({
  kind,
  on,
  pending,
  label,
  title,
  onClick,
  className,
}: {
  kind: keyof typeof KINDS;
  on: boolean;
  pending: boolean;
  label: string;
  title: string;
  onClick: () => void;
  /** Its corner of the poster. */
  className: string;
}) {
  const [hover, setHover] = useState(false); // mouse only: a tap shouldn't leave the X showing
  const undo = on && hover;
  const style = KINDS[kind];
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      disabled={pending}
      aria-label={label}
      title={title}
      // The visible circle is 32px; ::before widens the tap area to 44px.
      className={cn(
        "group/add absolute flex size-8 items-center justify-center rounded-full before:absolute before:-inset-1.5 before:content-['']",
        pending && "opacity-60",
        className,
      )}
    >
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-full transition-[background-color,color,box-shadow,transform] duration-200 group-hover/add:scale-110 group-active/add:scale-95",
          undo ? "bg-danger text-bg ring-1 ring-danger shadow-[0_0_18px_rgba(255,138,128,0.5)]" : on ? style.on : style.off,
        )}
      >
        <m.svg
          viewBox="0 0 24 24"
          width={16}
          height={16}
          aria-hidden
          initial={false}
          animate={{ rotate: on ? 360 : 0 }}
          whileTap={{ scale: 0.8 }}
          transition={{ type: "spring", bounce: 0.35, duration: 0.55 }}
        >
          <m.path
            fill="none"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ d: undo ? X : on ? CHECK : style.icon }}
            transition={{ type: "spring", bounce: 0.35, duration: 0.55 }}
          />
        </m.svg>
      </span>
    </button>
  );
}
