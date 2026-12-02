// Magic UI AvatarCircles (MIT, magicui.design/r/avatar-circles), adapted: Cue keeps no profile pictures, so each
// person gets a generated Boring Avatars face from their name (the same name always draws the same face).
// A small status dot can mark each person.
import Avatar from "boring-avatars";
import { cn } from "../../lib/format";

// Cue's palette: amber accent, green "done", and the light fills the circles used before.
const COLORS = ["#f2b84b", "#9be38a", "#8ec5ff", "#f5a3c7", "#c4b5fd"];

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
          style={{ ...style, zIndex: shown.length - i }}
          className={cn("relative flex shrink-0 items-center justify-center rounded-full ring-2", ringClassName)}
        >
          <Avatar name={p.name} variant="beam" colors={COLORS} size={size} />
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
