import type { CSSProperties } from "react";

/**
 * A slide's background: a flat colour with one moving shape on it. `ink` is the text colour, and it has to read on
 * `bg` and on both `tones`, because text can sit on top of any of them.
 */
export type Backdrop = {
  bg: string;
  ink: string;
  shape?: "rings" | "burst" | "stripes";
  tones?: [string, string];
  /** Repeated across the slide in giant rows that drift opposite ways, in the first tone. */
  words?: string;
};

const DARK = "#160a2e";
const LIGHT = "#ffffff";

export const BACKDROPS = {
  intro: { bg: "#f2b84b", ink: DARK, shape: "rings", tones: ["#ff8f6b", "#c9a3ff"] },
  time: { bg: "#5b2be0", ink: LIGHT, shape: "burst", tones: ["#5b2be0", "#4a1cc7"] },
  topFive: { bg: "#ff8f6b", ink: DARK, shape: "stripes", tones: ["#ffa98c", "#f2b84b"] },
  genres: { bg: "#c9f26b", ink: DARK, shape: "rings", tones: ["#8fe0a8", "#f5e663"] },
  director: { bg: "#c9a3ff", ink: DARK, shape: "burst", tones: ["#c9a3ff", "#b98aff"] },
  creator: { bg: "#1238c9", ink: LIGHT, shape: "rings", tones: ["#0f2a99", "#4a1cc7"] },
  era: { bg: "#ff8ac2", ink: DARK, tones: ["#ff9fce", "#ff9fce"] },
  finished: { bg: "#0c5c3f", ink: LIGHT, shape: "stripes", tones: ["#0a4a33", "#0b5160"] },
  critic: { bg: "#f2b84b", ink: DARK, shape: "burst", tones: ["#f2b84b", "#ffcd70"] },
  deepCut: { bg: "#160a2e", ink: LIGHT, shape: "rings", tones: ["#2e1a70", "#4a1cc7"] },
  reviews: { bg: "linear-gradient(135deg, #f2b84b 50%, #ff8f6b 50%)", ink: DARK },
  services: { bg: "#0b4f8a", ink: LIGHT, shape: "stripes", tones: ["#0a4274", "#1238c9"] },
  buddy: { bg: "#c9f26b", ink: DARK, shape: "burst", tones: ["#c9f26b", "#b5e34a"] },
  summary: { bg: "#5b2be0", ink: LIGHT, shape: "rings", tones: ["#4a1cc7", "#7a22b8"] },
} satisfies Record<string, Backdrop>;

export function WrappedBackdrop({ bg, shape, tones, words }: Backdrop) {
  const vars = { background: bg, "--a": tones?.[0], "--b": tones?.[1] } as CSSProperties;
  return (
    <div className="wrap-bg absolute inset-0 overflow-hidden" style={vars} aria-hidden>
      {shape === "rings" && (
        <div className="wrap-rings">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} style={{ "--i": i } as CSSProperties} />
          ))}
        </div>
      )}
      {shape === "burst" && <div className="wrap-burst" />}
      {shape === "stripes" && <div className="wrap-stripes" />}
      {words && (
        <div className="wrap-words font-display">
          {Array.from({ length: 7 }, (_, i) => (
            <p key={i}>{`${words} `.repeat(12)}</p>
          ))}
        </div>
      )}
    </div>
  );
}
