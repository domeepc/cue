import { Component, type ReactNode } from "react";
import { isOverLimit } from "../lib/format";
import { ErrorPage } from "./UsageLimit";

/** Shows a way back when a page fails to render (a Convex query that errors throws there), instead of a blank app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean; overLimit: boolean }> {
  state = { failed: false, overLimit: false };
  static getDerivedStateFromError = (e: unknown) => ({ failed: true, overLimit: isOverLimit(e) });

  render() {
    return this.state.failed ? <ErrorPage overLimit={this.state.overLimit} /> : this.props.children;
  }
}
