import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import type { RefObject } from "react";
import { api } from "../../convex/_generated/api";
import { navigate } from "../lib/router";
import { ConfirmDialog } from "./ConfirmDialog";

/** Native <dialog> confirming account deletion; open it with dialog.current.showModal(). */
export function DeleteAccountDialog({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const deleteAccount = useMutation(api.users.deleteAccount);
  const { signOut } = useAuthActions();
  return (
    <ConfirmDialog
      dialog={dialog}
      title="Delete your account?"
      body="Your lists, watch progress, reviews and Wrapped link are deleted, and people you shared lists with lose them. This can't be undone."
      action="Delete account"
      busyLabel="Deleting…"
      onConfirm={async () => {
        await deleteAccount({});
        // The session is already gone on the server; this clears the local tokens.
        await signOut().catch(() => {});
        navigate("/");
      }}
    />
  );
}
