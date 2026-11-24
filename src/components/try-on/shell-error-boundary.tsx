import { Component, type ReactNode } from "react";

import { reportLovableError } from "@/lib/lovable-error-reporting";
import { clearBundleReloadFlag, isStaleBundleError, tryBundleReload } from "@/lib/bundle-recovery";

type Props = {
  children: ReactNode;
  /** Injected in tests; production reloads the tab. */
  reload?: () => void;
};

// Catches render failures in the app shell. A stale dependency chunk leaves
// React null inside a component library, so the boundary reloads for a fresh
// bundle once per session before showing a recovery panel.
export class ShellErrorBoundary extends Component<Props, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error) {
    reportLovableError(error, { boundary: "tanstack_shell_error_boundary" });
    if (isStaleBundleError(error)) tryBundleReload(this.props.reload);
  }

  override render() {
    if (this.state.error) return <ShellFallback />;
    return this.props.children;
  }
}

function ShellFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="max-w-md text-center">
        <p className="text-xs font-semibold uppercase text-primary">SÉRIE</p>
        <h1 className="mt-3 font-serif text-3xl">This page needs a refresh</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The studio didn't load cleanly. Reloading brings back the latest version.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              clearBundleReloadFlag();
              window.location.reload();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Reload the page
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}
