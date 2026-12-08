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

  // Lists made without an account follow you into the one you sign up or in with (see App's claim).
  // The token is kept in localStorage, so it survives Google's full-page redirect.
  const handOverLists = async () => {
    if (!viewer?.anonymous) return;
    const token = await startTransfer({});
    if (token) saveTransfer(token);
  };

  const google = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await handOverLists();
      // Navigates away to Google, then back to this page signed in. Same origin matters: www and the bare domain keep separate storage.
      await signIn("google", { redirectTo: location.href });
    } catch {
      setError("Couldn't reach Google. Try again, or use your email instead.");
      setBusy(false);
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const dialog = form.closest("dialog");
    setBusy(true);
    setError(undefined);
    try {
      await handOverLists();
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

  const field = "h-12 w-full rounded-xl border border-line-2 bg-sunk px-3.5 text-[0.9375rem] text-ink outline-none placeholder:text-ink-3 focus:border-accent";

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

        <button
          type="button"
          onClick={google}
          disabled={busy}
          className={cn(
            "press flex h-12 items-center justify-center gap-3 rounded-xl border border-line-2 bg-sunk text-[0.9375rem] font-semibold text-ink hover:bg-hover",
            busy && "opacity-60",
          )}
        >
          <GoogleLogo />
          Continue with Google
        </button>
        <div className="flex items-center gap-3 text-xs text-ink-3" aria-hidden="true">
          <span className="h-px flex-1 bg-line" />
          or with email
          <span className="h-px flex-1 bg-line" />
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
          className={cn("press mt-1 h-12 rounded-xl bg-accent text-[0.9375rem] font-semibold text-bg", busy && "opacity-60")}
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

/** Google's "G" mark, in its brand colours as their sign-in guidelines ask. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width={20} height={20} aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
