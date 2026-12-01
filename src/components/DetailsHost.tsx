import { AnimatePresence, m, useDragControls } from "motion/react";
import { useEffect, useId, useRef } from "react";
import type { Id } from "../../convex/_generated/dataModel";
import { project } from "../lib/format";
import { useMediaQuery } from "../lib/hooks";
import { ShowDetails } from "./ShowDetails";

/**
 * Desktop: a sticky side panel next to the grid.
 * Phone: a bottom sheet that tracks the finger 1:1 from its handle and is dismissed by
 * projecting the release velocity (a flick closes it even from a short drag).
 */
export function DetailsHost({ showId, onClose }: { showId?: Id<"shows">; onClose: () => void }) {
  const desktop = useMediaQuery("(min-width: 1024px)");
  const titleId = useId();

  if (desktop) {
    return (
      <AnimatePresence initial={false}>
        {showId && (
          <m.aside
            key="panel"
            aria-label="Show details"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            className="panel sticky top-24 max-h-[calc(100dvh-7rem)] w-[400px] shrink-0 overflow-y-auto overscroll-contain rounded-3xl border border-line shadow-[0_30px_80px_rgba(0,0,0,0.45)]"
          >
            <ShowDetails showId={showId} onClose={onClose} titleId={titleId} />
          </m.aside>
        )}
      </AnimatePresence>
    );
  }
  return <Sheet showId={showId} onClose={onClose} titleId={titleId} />;
}

function Sheet({ showId, onClose, titleId }: { showId?: Id<"shows">; onClose: () => void; titleId: string }) {
  const controls = useDragControls();
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showId) return;
    const opener = document.activeElement as HTMLElement | null;
    sheet.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [showId, onClose]);

  return (
    <AnimatePresence>
      {showId && (
        <>
          <m.div
            key="scrim"
            className="fixed inset-0 z-40 bg-black/55"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden
          />
          <m.div
            key="sheet"
            ref={sheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", bounce: 0, duration: 0.3 }}
            drag="y"
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 1 }} // rubber-band upward, follow 1:1 downward
            onDragEnd={(_, info) => {
              const h = sheet.current?.offsetHeight ?? 600;
              if (info.offset.y + project(info.velocity.y) > h * 0.5) onClose();
            }}
            className="panel fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col overflow-hidden rounded-t-3xl border-t border-line outline-none"
          >
            <div
              onPointerDown={(e) => controls.start(e)}
              className="flex h-7 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
              aria-hidden
            >
              <span className="h-1.5 w-10 rounded-full bg-line-2" />
            </div>
            <div className="overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
              <ShowDetails showId={showId} onClose={onClose} titleId={titleId} />
            </div>
          </m.div>
        </>
      )}
    </AnimatePresence>
  );
}
