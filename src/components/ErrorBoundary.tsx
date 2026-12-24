import { Component, type ReactNode } from "react";

/** Shows a way back when a page fails to render (a Convex query that errors throws there), instead of a blank app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main id="main" className="mx-auto max-w-[1360px] gutter py-24">
        <div role="alert">
          <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">This page couldn’t load</h1>
          <p className="mt-3 max-w-md text-ink-2">Something went wrong on our side. Your lists are safe.</p>
        </div>
        <button type="button" onClick={() => location.reload()} className="press mt-8 h-12 rounded-xl bg-accent px-6 font-semibold text-bg">
          Reload
        </button>
      </main>
    );
  }
}
