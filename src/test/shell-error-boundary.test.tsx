import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ShellErrorBoundary } from "@/components/try-on/shell-error-boundary";

function Throwing({ error }: { error: Error }): never {
  throw error;
}

describe("Shell error boundary", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("shows a recovery panel and reloads once for the stale-chunk failure", () => {
    const reload = vi.fn();

    render(
      <ShellErrorBoundary reload={reload}>
        <Throwing error={new TypeError("Cannot read properties of null (reading 'useCallback')")} />
      </ShellErrorBoundary>,
    );

    expect(screen.getByRole("heading", { name: "This page needs a refresh" })).toBeTruthy();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("shows the panel without reloading for an ordinary failure", () => {
    const reload = vi.fn();

    render(
      <ShellErrorBoundary reload={reload}>
        <Throwing error={new Error("Image service returned no try-on preview")} />
      </ShellErrorBoundary>,
    );

    expect(screen.getByRole("heading", { name: "This page needs a refresh" })).toBeTruthy();
    expect(reload).not.toHaveBeenCalled();
  });

  it("renders the app when nothing throws", () => {
    render(
      <ShellErrorBoundary>
        <p>The wardrobe</p>
      </ShellErrorBoundary>,
    );

    expect(screen.getByText("The wardrobe")).toBeTruthy();
  });
});
