import { cn } from "../lib/format";

/** The drawn part of a switch. The button around it carries role="switch" and aria-checked. */
export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span className={cn("flex h-[26px] w-11 shrink-0 rounded-full p-[3px] transition-colors duration-200", on ? "justify-end bg-accent" : "justify-start bg-line-2")} aria-hidden>
      <span className="size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.3)]" />
    </span>
  );
}
