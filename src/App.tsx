import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { Header } from "./components/Header";
import { SignInDialog } from "./components/SignInDialog";
import { Toaster } from "./components/Toast";
import { useOnline } from "./lib/hooks";
import { Link, usePathname } from "./lib/router";
import { clearTransfer, peekTransfer } from "./lib/transfer";
import { Discover } from "./pages/Discover";

// Secondary routes load on demand so the Discover screen ships the least JS.
const Lists = lazy(() => import("./pages/Lists").then((m) => ({ default: m.Lists })));
const Shared = lazy(() => import("./pages/Shared").then((m) => ({ default: m.Shared })));
const SharedLists = lazy(() => import("./pages/SharedLists").then((m) => ({ default: m.SharedLists })));
const Wrapped = lazy(() => import("./pages/Wrapped").then((m) => ({ default: m.Wrapped })));
const Legal = lazy(() => import("./pages/Legal").then((m) => ({ default: m.Legal })));
const Show = lazy(() => import("./components/ShowDetails").then((m) => ({ default: m.ShowDetails })));

const SignInContext = createContext<(reason?: string) => void>(() => {});
/** Opens the sign-in dialog, for things that need a real account (reviews, keeping lists across devices). */
export const useRequireSignIn = () => useContext(SignInContext);

const EnsureUserContext = createContext<() => Promise<void>>(async () => {});
/**
 * Makes sure there is a session, signing in anonymously if needed, so lists work without an account.
 * Resolves once the server has accepted the session, so the next mutation runs as that user.
 */
export const useEnsureUser = () => useContext(EnsureUserContext);

function useAnonymousSessions() {
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const authed = useRef(isAuthenticated);
  const waiters = useRef<(() => void)[]>([]);
  const pending = useRef<Promise<void> | null>(null);

  useEffect(() => {
    authed.current = isAuthenticated;
    if (isAuthenticated) waiters.current.splice(0).forEach((resolve) => resolve());
  }, [isAuthenticated]);

  // Once a real account is signed in, pull in the lists from the anonymous session it replaced.
  const viewer = useQuery(api.users.viewer);
  const claim = useMutation(api.users.claimTransfer);
  const claiming = useRef(false);
  useEffect(() => {
    if (!viewer || viewer.anonymous) return;
    const token = peekTransfer();
    if (!token || claiming.current) return;
    claiming.current = true;
    // Cleared only once the server answered; a failed claim is retried on the next load.
    claim({ token })
      .then(clearTransfer, (e) => console.warn("Couldn't move your lists over:", e))
      .finally(() => (claiming.current = false));
  }, [viewer, claim]);

  return useCallback(() => {
    if (authed.current) return Promise.resolve();
    // One anonymous account even if several buttons are pressed at once.
    pending.current ??= (async () => {
      const ready = new Promise<void>((resolve) => waiters.current.push(resolve));
      await signIn("anonymous");
      await ready;
    })().finally(() => {
      pending.current = null;
    });
    return pending.current;
  }, [signIn]);
}

export function App() {
  const path = usePathname();
  const online = useOnline();
  const ensureUser = useAnonymousSessions();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<string>();
  const requireSignIn = useCallback((why?: string) => {
    setReason(why);
    dialog.current?.showModal();
  }, []);

  const token = path.match(/^\/l\/([\w-]+)\/?$/)?.[1];
  const showId = path.match(/^\/show\/(\w+)\/?$/)?.[1];
  const wrappedToken = path.match(/^\/w\/([\w-]+)\/?$/)?.[1];
  const page = token ? (
    <Shared token={token} />
  ) : showId ? (
    <Show key={showId} id={showId} />
  ) : wrappedToken ? (
    <Wrapped key={wrappedToken} token={wrappedToken} />
  ) : path.startsWith("/wrapped") ? (
    <Wrapped />
  ) : path.startsWith("/legal") ? (
    <Legal />
  ) : path.startsWith("/shared") ? (
    <SharedLists />
  ) : path.startsWith("/lists") ? (
    <Lists />
  ) : (
    <Discover />
  );

  return (
    <SignInContext.Provider value={requireSignIn}>
      <EnsureUserContext.Provider value={ensureUser}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to content
      </a>
      <Header />
      <Toaster />
      {!online && (
        <p role="status" className="mx-auto max-w-[1360px] gutter pt-4">
          <span className="block rounded-xl border border-line-2 bg-surface px-4 py-3 text-sm text-ink-2">
            You’re offline. Shows and lists will load again as soon as you reconnect.
          </span>
        </p>
      )}
      <Suspense fallback={<div className="mx-auto h-[60vh] max-w-[1360px]" aria-busy="true" />}>{page}</Suspense>
      <Footer />
      {/* Room for the phone tab bar, so the footer isn't hidden under it. */}
      <div aria-hidden className="h-[calc(env(safe-area-inset-bottom)+6rem)] md:hidden" />
      <SignInDialog ref={dialog} reason={reason} />
      </EnsureUserContext.Provider>
    </SignInContext.Provider>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-[1360px] border-t border-line gutter py-10 text-xs leading-relaxed text-ink-3">
      <p>
        Show data and images from{" "}
        <a className="underline hover:text-ink" href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">
          TMDB
        </a>
        . This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability from{" "}
        <a className="underline hover:text-ink" href="https://www.justwatch.com/" target="_blank" rel="noopener noreferrer">
          JustWatch
        </a>{" "}
        via TMDB.
      </p>
      <nav aria-label="Legal" className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        <Link to="/legal#terms" className="underline-offset-4 hover:text-ink hover:underline">
          Terms of Service
        </Link>
        <Link to="/legal#privacy" className="underline-offset-4 hover:text-ink hover:underline">
          Privacy Policy
        </Link>
        <Link to="/legal#credits" className="underline-offset-4 hover:text-ink hover:underline">
          Credits
        </Link>
      </nav>
    </footer>
  );
}
