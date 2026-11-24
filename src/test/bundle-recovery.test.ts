import { beforeEach, describe, expect, it, vi } from "vitest";

import { clearBundleReloadFlag, isStaleBundleError, tryBundleReload } from "@/lib/bundle-recovery";

describe("Bundle recovery", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("recognizes the stale-chunk failure that blanks the studio", () => {
    expect(
      isStaleBundleError(new TypeError("Cannot read properties of null (reading 'useCallback')")),
    ).toBe(true);
    expect(
      isStaleBundleError(new Error("Failed to fetch dynamically imported module: /studio")),
    ).toBe(true);
  });

  it("leaves ordinary failures alone", () => {
    expect(isStaleBundleError(new Error("Image service returned no try-on preview"))).toBe(false);
    expect(isStaleBundleError(null)).toBe(false);
  });

  it("reloads once per session for a stale bundle", () => {
    const reload = vi.fn();

    expect(tryBundleReload(reload)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(tryBundleReload(reload)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("allows a reload again after the app renders", () => {
    const reload = vi.fn();

    tryBundleReload(reload);
    clearBundleReloadFlag();

    expect(tryBundleReload(reload)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
