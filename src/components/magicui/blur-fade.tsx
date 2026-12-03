// Magic UI BlurFade (MIT, magicui.design/r/blur-fade), adapted: `m` instead of `motion`
// so it works inside LazyMotion and keeps the bundle small.
import { useRef } from "react";
import { AnimatePresence, m, useInView, useReducedMotion, type MotionProps, type UseInViewOptions, type Variants } from "motion/react";

type MarginType = UseInViewOptions["margin"];

interface BlurFadeProps extends MotionProps {
  children: React.ReactNode;
  className?: string;
  duration?: number;
  delay?: number;
  offset?: number;
  direction?: "up" | "down" | "left" | "right";
  inView?: boolean;
  inViewMargin?: MarginType;
  blur?: string;
}

export function BlurFade({
  children,
  className,
  duration = 0.4,
  delay = 0,
  offset = 6,
  direction = "down",
  inView = false,
  inViewMargin = "-50px",
  blur = "6px",
  ...props
}: BlurFadeProps) {
  const ref = useRef(null);
  const inViewResult = useInView(ref, { once: true, margin: inViewMargin });
  const isInView = !inView || inViewResult;
  // A transform string, not the x/y shorthands (CSS variables, main thread): grids of these mount while data loads.
  // reducedMotion="user" only skips the shorthands, so reduced motion is handled here: only the fade stays.
  const reduce = useReducedMotion();
  const axis = direction === "left" || direction === "right" ? "X" : "Y";
  const from = direction === "right" || direction === "down" ? -offset : offset;
  const animateBlur = blur !== "0px";
  const variants: Variants = {
    hidden: {
      transform: reduce ? "none" : `translate${axis}(${from}px)`,
      opacity: 0,
      ...(animateBlur ? { filter: `blur(${blur})` } : {}),
    },
    visible: { transform: reduce ? "none" : `translate${axis}(0px)`, opacity: 1, ...(animateBlur ? { filter: "blur(0px)" } : {}) },
  };

  return (
    <AnimatePresence>
      <m.div
        ref={ref}
        initial="hidden"
        animate={isInView ? "visible" : "hidden"}
        exit="hidden"
        variants={variants}
        transition={{ delay: 0.04 + delay, duration, ease: "easeOut" }}
        className={className}
        {...props}
      >
        {children}
      </m.div>
    </AnimatePresence>
  );
}
