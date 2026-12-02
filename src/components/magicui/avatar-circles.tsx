// Magic UI AvatarCircles (MIT, magicui.design/r/avatar-circles), adapted: initials instead of photos (Cue keeps no
// profile pictures), a colour per name, and dark text on light fills so every circle passes WCAG AA, on the page
// and on frosted glass over artwork. A small status dot can mark each person.
import { cn } from "../../lib/format";

// Light fills: near-black text on each is 9:1 or better.
const FILLS = ["#f2b84b", "#9be38a", "#8ec5ff", "#f5a3c7", "#c4b5fd", "#7ee0d0", "#ffb38a"];

const fill = (name: string) => FILLS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % FILLS.length];
export const initial = (name: string) => [...name.trim()][0]?.toUpperCase() ?? "?";

export type Person = { name: string; dot?: "done" | "progress" };

export function AvatarCircles({
  people,
  max = 4,
  size = 28,
  ringClassName = "ring-bg",
  className,
}: {
  people: Person[];
  max?: number;
  size?: number;
  /** The ring separates overlapping circles; match it to what they sit on. */
  ringClassName?: string;
  className?: string;
}) {
  const shown = people.slice(0, max);
  const more = people.length - shown.length;
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) };
  return (
    <span className={cn("flex items-center -space-x-1.5", className)} aria-hidden>
      {shown.map((p, i) => (
        <span
          key={`${p.name}-${i}`}
          style={{ ...style, background: fill(p.name), zIndex: shown.length - i }}
          className={cn("relative flex shrink-0 items-center justify-center rounded-full font-semibold text-bg ring-2", ringClassName)}
        >
          {initial(p.name)}
          {p.dot && (
            <span
              className={cn(
                "absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2",
                ringClassName,
                p.dot === "done" ? "bg-done" : "bg-accent",
              )}
            />
          )}
        </span>
      ))}
      {more > 0 && (
        <span style={style} className={cn("relative flex shrink-0 items-center justify-center rounded-full bg-ink font-semibold text-bg ring-2", ringClassName)}>
          +{more}
        </span>
      )}
    </span>
  );
}
