import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import { useState, type RefObject } from "react";
import { api } from "../../convex/_generated/api";
import { errorMessage } from "../lib/format";
import { navigate } from "../lib/router";

/** Native <dialog> confirming account deletion; open it with dialog.current.showModal(). */
export function DeleteAccountDialog({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const deleteAccount = useMutation(api.users.deleteAccount);
  const { signOut } = useAuthActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const confirm = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await deleteAccount({});
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
      return;
    }
    // The session is already gone on the server; this clears the local tokens.
    await signOut().catch(() => {});
    dialog.current?.close();
    navigate("/");
  };

  return (
      <dialog
        ref={dialog}
        aria-labelledby="delete-account-title"
        onClose={() => setError(undefined)}
        className="sheet-dialog m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-line bg-surface p-0 text-ink shadow-2xl"
      >
        <div className="flex flex-col gap-4 p-6">
          <div>
            <h2 id="delete-account-title" className="font-display text-2xl font-semibold tracking-[-0.02em]">
              Delete your account?
            </h2>
            <p className="mt-1.5 text-sm text-ink-2">
              Your lists, watch progress, reviews and Wrapped link are deleted, and people you shared lists with lose them. This can't be undone.
            </p>
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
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
              {busy ? "Deleting…" : "Delete account"}
            </button>
          </div>
        </div>
      </dialog>
  );
}
