// Magic UI BlurFade (MIT, magicui.design/r/blur-fade), adapted: `m` instead of `motion` so it works inside LazyMotion
// and keeps the bundle small, and only the part Cue uses: a fade that rises in once scrolled into view, no blur.
import { useRef, type ReactNode } from "react";
import { m, useInView, useReducedMotion } from "motion/react";

export function BlurFade({ children, delay }: { children: ReactNode; delay: number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  // A transform string, not the x/y shorthands (CSS variables, main thread): grids of these mount while data loads.
  // reducedMotion="user" only skips the shorthands, so reduced motion is handled here: only the fade stays.
  const reduce = useReducedMotion();
  const hidden = { opacity: 0, transform: reduce ? "none" : "translateY(10px)" };
  const visible = { opacity: 1, transform: reduce ? "none" : "translateY(0px)" };
  return (
    <m.div ref={ref} initial={hidden} animate={inView ? visible : hidden} transition={{ delay: 0.04 + delay, duration: 0.4, ease: "easeOut" }}>
      {children}
    </m.div>
  );
}
