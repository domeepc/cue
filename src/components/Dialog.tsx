import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "./icons";

/** Native <dialog>, open while mounted. Closes on the X, Esc or a tap on the backdrop; unmount it in onClose. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} // tap on the dimmed backdrop
      className="sheet-dialog m-auto w-[min(28rem,calc(100vw-2rem))] rounded-3xl border border-line bg-surface p-0 text-ink shadow-2xl"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="min-w-0 pt-1.5 font-display text-[1.375rem] font-semibold leading-snug tracking-[-0.02em] [overflow-wrap:anywhere]">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-line text-ink hover:bg-line-2"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
