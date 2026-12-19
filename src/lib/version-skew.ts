import { getAppVersion } from "@/lib/app-version";

/**
 * A one-way flag: once a response says the server runs another version, this
 * page load is stale until it is reloaded, and a reload resets the module. So
 * there is no way to lower it, and nothing to keep in step with a cache.
 *
 * A tiny store rather than TanStack Store: that is not a direct dependency,
 * and CLAUDE.md forbids importing a transitive one. Same shape as
 * `use-offline.ts` — `useSyncExternalStore` over a subscribe/getSnapshot pair.
 */
let newVersionAvailable = false;
const listeners = new Set<() => void>();

/**
 * Called by `fetchJson` with every response's `X-App-Version`. A missing header
 * (a proxy that strips it, an error page from something in front of the app)
 * and an unknown own version both mean "cannot tell", which is not a mismatch:
 * raising the flag on them would reload a healthy app in a loop.
 */
export function noteServerVersion(serverVersion: string | null): void {
  if (newVersionAvailable || !serverVersion) return;
  const own = getAppVersion();
  if (!own || serverVersion === own) return;
  newVersionAvailable = true;
  listeners.forEach((listener) => listener());
}

export function subscribeNewVersion(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isNewVersionAvailable(): boolean {
  return newVersionAvailable;
}

/** Tests only: a real page load starts from a fresh module. */
export function resetVersionSkew(): void {
  newVersionAvailable = false;
}
