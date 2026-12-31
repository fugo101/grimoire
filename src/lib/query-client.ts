import {
  QueryCache,
  QueryClient,
  environmentManager,
} from "@tanstack/react-query";
import { ApiNotFoundError, ApiUnauthorizedError } from "@/lib/api";

/**
 * A server-side client must be fresh per request (a module-scope one would
 * leak cached data between visitors), while the browser needs exactly one
 * instance for its whole lifetime — recreating it on every render would drop
 * the cache React just hydrated.
 *
 * This cache is what a screen inside the app is drawn from (ADR-0009). Within
 * `staleTime` a screen, month or filter seen before shows with no request at
 * all; after it, it still shows at once and is refreshed behind. Nothing is ever dropped
 * (`gcTime`): the router keeps the figures the page was loaded with, and once
 * an entry was gone they would take its place, from before any save since.
 *
 * `retry` stops immediately on `ApiUnauthorizedError` rather than the default
 * 3 attempts with backoff — without it, an expired session would retry three
 * times before the `onError` below ever got a chance to redirect anywhere,
 * turning a session expiry into several seconds of visible nothing.
 *
 * `onError` on the cache, not on individual queries: a session can expire
 * behind any of them. A full-page navigation to `/login`, not `next/navigation`,
 * is deliberate — it also discards this QueryClient and every other piece of
 * client memory, which is the right amount of reset for an auth loss, not
 * just the convenient one.
 */
function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: Infinity,
        retry: (failureCount, error) =>
          error instanceof ApiUnauthorizedError ||
          error instanceof ApiNotFoundError
            ? false
            : failureCount < 3,
      },
      /*
       * The app is online-only: there is no offline queue to resume a paused
       * mutation into. The default `networkMode: "online"` would pause one
       * while the browser reports offline, leaving its spinner up forever;
       * "always" lets it fail so `onError` can show the offline toast.
       */
      mutations: { networkMode: "always" },
    },
    queryCache: new QueryCache({
      onError: (error) => {
        if (
          error instanceof ApiUnauthorizedError &&
          typeof window !== "undefined"
        ) {
          window.location.assign("/login");
        }
      },
    }),
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  if (environmentManager.isServer()) {
    return makeQueryClient();
  }
  return (browserQueryClient ??= makeQueryClient());
}
