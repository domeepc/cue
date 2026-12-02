import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent, type Ref } from "react";
import { api } from "../../convex/_generated/api";
import { cn } from "../lib/format";
import { Link } from "../lib/router";
import { saveTransfer } from "../lib/transfer";
import { Icon } from "./icons";

/** Native <dialog>: focus trap, Esc to close and inert background come from the browser. */
const closeDialog = (e: { currentTarget: Element }) => e.currentTarget.closest("dialog")?.close();

export function SignInDialog({ ref, reason }: { ref: Ref<HTMLDialogElement>; reason?: string }) {
  const { signIn } = useAuthActions();
  const viewer = useQuery(api.users.viewer);
  const startTransfer = useMutation(api.users.startTransfer);
  const [flow, setFlow] = useState<"signIn" | "signUp">("signIn");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const dialog = form.closest("dialog");
    setBusy(true);
    setError(undefined);
    try {
      // Lists made without an account follow you into the one you sign up or in with (see App's claim).
      if (viewer?.anonymous) {
        const token = await startTransfer({});
        if (token) saveTransfer(token);
      }
      await signIn("password", new FormData(form));
      // Convex Auth keeps sending the anonymous token while the app stays signed in (a known @convex-dev/auth gap),
      // so reload to pick up the account's token. The new token and the list hand-over are already in localStorage.
      if (viewer?.anonymous) return location.reload();
      form.reset();
      dialog?.close();
    } catch {
      // One message for every failure, so it doesn't reveal which emails have accounts.
      setError(
        flow === "signIn"
          ? "That email and password don't match. Check them, or create an account."
          : "Couldn't create the account. Use a valid email and a password of at least 8 characters, or sign in if you already have one.",
      );
    } finally {
      setBusy(false);
    }
  };

  const field = "h-12 w-full rounded-xl border border-line-2 bg-sunk px-3.5 text-[15px] text-ink outline-none placeholder:text-ink-3 focus:border-accent";

  return (
    <dialog
      ref={ref}
      aria-labelledby="signin-title"
      className="sheet-dialog m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-line bg-surface p-0 text-ink shadow-2xl"
      onClose={() => setError(undefined)}
    >
      <form onSubmit={submit} className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="signin-title" className="font-display text-2xl font-semibold tracking-[-0.02em]">
              {flow === "signIn" ? "Sign in to Cue" : "Create your account"}
            </h2>
            <p className="mt-1.5 text-sm text-ink-2">{reason ?? "Save shows to lists and pick up where you left off on any device."}</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
            className="press -mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-hover hover:text-ink"
          >
            <Icon name="close" size={22} />
          </button>
        </div>

        {flow === "signUp" && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Name <span className="sr-only">(shown on lists you share)</span>
            <input name="name" autoComplete="nickname" maxLength={40} required className={field} />
            <span className="text-xs font-normal text-ink-3">Shown on lists you share.</span>
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Email
          <input name="email" type="email" autoComplete="email" maxLength={254} required className={field} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Password
          <input
            name="password"
            type="password"
            autoComplete={flow === "signIn" ? "current-password" : "new-password"}
            minLength={8}
            maxLength={128}
            required
            className={field}
          />
        </label>
        <input name="flow" type="hidden" value={flow} />

        {error && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className={cn("press mt-1 h-12 rounded-xl bg-accent text-[15px] font-semibold text-bg", busy && "opacity-60")}
        >
          {busy ? "One moment…" : flow === "signIn" ? "Sign in" : "Create account"}
        </button>
        {flow === "signUp" && (
          <p className="text-center text-xs leading-relaxed text-ink-3">
            By creating an account you agree to the{" "}
            <Link to="/legal#terms" onClick={closeDialog} className="text-ink-2 underline underline-offset-2 hover:text-ink">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link to="/legal#privacy" onClick={closeDialog} className="text-ink-2 underline underline-offset-2 hover:text-ink">
              Privacy Policy
            </Link>
            .
          </p>
        )}
        <p className="text-center text-sm text-ink-2">
          {flow === "signIn" ? "New to Cue?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setFlow(flow === "signIn" ? "signUp" : "signIn");
              setError(undefined);
            }}
            className="rounded font-semibold text-accent underline-offset-4 hover:underline"
          >
            {flow === "signIn" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </form>
    </dialog>
  );
}
