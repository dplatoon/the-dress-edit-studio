// A stale dependency chunk (the browser holding an old copy of an optimized
// module while React itself is the new one) makes React read as null inside a
// component library and blank the screen. Those failures recover by fetching a
// fresh bundle, so the shell boundary reloads once instead of leaving the user
// on an empty page.

const RELOAD_FLAG = "serie-bundle-reload-attempted";

const STALE_BUNDLE_PATTERNS = [
  /Cannot read properties of null/i,
  /Cannot read properties of undefined/i,
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
  /Loading (CSS )?chunk\b.*failed/i,
  /Failed to load module script/i,
];

export function isStaleBundleError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return STALE_BUNDLE_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Reloads once per session for a stale-bundle failure. Returns true when a
 * reload was started, false when one was already attempted.
 */
export function tryBundleReload(reload: () => void = () => window.location.reload()): boolean {
  if (typeof window === "undefined") return false;

  try {
    if (window.sessionStorage.getItem(RELOAD_FLAG)) return false;
    window.sessionStorage.setItem(RELOAD_FLAG, String(Date.now()));
  } catch {
    return false;
  }

  reload();
  return true;
}

/** Called after the app renders, so a later failure is allowed one reload again. */
export function clearBundleReloadFlag(): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(RELOAD_FLAG);
  } catch {
    // Storage unavailable (private mode): nothing to clear.
  }
}
