import { useId, useState, type RefObject } from "react";
import { errorMessage } from "../lib/format";

/** Native <dialog> confirming a destructive action; open it with dialog.current.showModal(). Closes once onConfirm resolves. */
export function ConfirmDialog({
  dialog,
  title,
  body,
  action,
  busyLabel,
  onConfirm,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  title: string;
  body: string;
  action: string;
  busyLabel: string;
  onConfirm: () => Promise<unknown>;
}) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const confirm = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm();
      dialog.current?.close();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={() => setError(undefined)}
      className="sheet-dialog m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-line bg-surface p-0 text-ink shadow-2xl"
    >
      <div className="flex flex-col gap-4 p-6">
        <div>
          <h2 id={titleId} className="font-display text-2xl font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">
            {title}
          </h2>
          <p className="mt-1.5 text-sm text-ink-2">{body}</p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => dialog.current?.close()}
            className="press h-11 rounded-xl border border-line-2 px-5 text-sm font-semibold hover:bg-hover"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={confirm}
            className="press frosted-danger h-11 rounded-xl px-5 text-sm font-semibold text-danger hover:bg-[rgb(110_20_20/0.7)] disabled:opacity-60"
          >
            {busy ? busyLabel : action}
          </button>
        </div>
      </div>
    </dialog>
  );
}
