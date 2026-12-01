import { createContext, lazy, Suspense, useCallback, useContext, useRef, useState } from "react";
import { Header } from "./components/Header";
import { SignInDialog } from "./components/SignInDialog";
import { useOnline } from "./lib/hooks";
import { Link, usePathname } from "./lib/router";
import { Discover } from "./pages/Discover";

// Secondary routes load on demand so the Discover screen ships the least JS.
const Lists = lazy(() => import("./pages/Lists").then((m) => ({ default: m.Lists })));
const Shared = lazy(() => import("./pages/Shared").then((m) => ({ default: m.Shared })));
const Legal = lazy(() => import("./pages/Legal").then((m) => ({ default: m.Legal })));
const Show = lazy(() => import("./components/ShowDetails").then((m) => ({ default: m.ShowDetails })));

const SignInContext = createContext<(reason?: string) => void>(() => {});
/** Opens the sign-in dialog, e.g. when a signed-out visitor taps "Add to list". */
export const useRequireSignIn = () => useContext(SignInContext);

export function App() {
  const path = usePathname();
  const online = useOnline();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<string>();
  const requireSignIn = useCallback((why?: string) => {
    setReason(why);
    dialog.current?.showModal();
  }, []);

  const token = path.match(/^\/l\/([\w-]+)\/?$/)?.[1];
  const showId = path.match(/^\/show\/(\w+)\/?$/)?.[1];
  const page = token ? (
    <Shared token={token} />
  ) : showId ? (
    <Show key={showId} id={showId} />
  ) : path.startsWith("/legal") ? (
    <Legal />
  ) : path.startsWith("/lists") ? (
    <Lists />
  ) : (
    <Discover />
  );

  return (
    <SignInContext.Provider value={requireSignIn}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to content
      </a>
      <Header />
      {!online && (
        <p role="status" className="mx-auto max-w-[1360px] px-4 pt-4 sm:px-8">
          <span className="block rounded-xl border border-line-2 bg-surface px-4 py-3 text-sm text-ink-2">
            You’re offline. Shows and lists will load again as soon as you reconnect.
          </span>
        </p>
      )}
      <Suspense fallback={<div className="mx-auto h-[60vh] max-w-[1360px]" aria-busy="true" />}>{page}</Suspense>
      <Footer />
      <SignInDialog ref={dialog} reason={reason} />
    </SignInContext.Provider>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-[1360px] border-t border-line px-4 py-10 text-xs leading-relaxed text-ink-3 sm:px-8">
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
