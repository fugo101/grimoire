import { useState, useSyncExternalStore } from "react";
import {
  hashKey,
  useQuery,
  useQueryClient,
  type DefaultError,
  type QueryKey,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { useDelayedPending } from "@/hooks/use-delayed-pending";
import { useOffline } from "@/hooks/use-offline";
import { ApiNotFoundError } from "@/lib/api";

/** Why figures that were asked for are not there, once there is more to say. */
export type Trouble = "slow" | "offline" | "failed" | null;

/** From here on a wait is put down to the network. */
export const SLOW_MS = 5000;

/**
 * A screen's figures, and whether they may be read as current.
 *
 * What is in the cache is shown at once and refreshed behind when it is old.
 * `isUpdating` is for the figures that must not pass for the answer meanwhile:
 * those of the month or filter before, and those a save has just made wrong.
 * Under `alwaysCurrent` that is every figure still being fetched again, or that
 * could not be, for a reader who cannot know that they changed.
 *
 * `dataKey` is the query key the figures belong to, which runs behind the one
 * asked for: name a period beside them from this and not from the URL.
 *
 * With nothing to show, `data` is undefined. A failure never takes the screen
 * away: what was there stays, `trouble` says why it is not newer, and
 * `NetworkNotice` tells the reader. Only what is gone (`isGone`) is left for
 * the screen to put into words.
 */
export function useScreenQuery<TData, TKey extends QueryKey>(
  options: UseQueryOptions<TData, DefaultError, TData, TKey>,
  { alwaysCurrent = false }: { alwaysCurrent?: boolean } = {}
) {
  const queryClient = useQueryClient();
  const query = useQuery(options);
  const isCurrent = query.data !== undefined;

  // State set while rendering, React's way of keeping what the last one was.
  // Not `keepPreviousData`, which lets go of it when the next one fails.
  const [last, setLast] = useState({
    data: query.data,
    key: options.queryKey,
  });
  if (
    isCurrent &&
    (last.data !== query.data ||
      hashKey(last.key) !== hashKey(options.queryKey))
  )
    setLast({ data: query.data, key: options.queryKey });

  // Read from the cache and not from `last`: a row deleted meanwhile has to go
  // from these too. Only while they are shown: signing out empties the cache,
  // and a screen drawn again for that would ask for its figures, signed out.
  const readLast = () =>
    isCurrent ? undefined : queryClient.getQueryData<TData>(last.key);
  const lastInCache = useSyncExternalStore(
    (onChange) => queryClient.getQueryCache().subscribe(onChange),
    readLast,
    readLast
  );

  // Not part of the result, so it is subscribed to and not merely read.
  const readInvalidated = () =>
    queryClient.getQueryState(options.queryKey)?.isInvalidated ?? false;
  const isInvalidated = useSyncExternalStore(
    (onChange) => queryClient.getQueryCache().subscribe(onChange),
    readInvalidated,
    readInvalidated
  );

  const isGone = query.error instanceof ApiNotFoundError;
  const isUpdating =
    !isCurrent ||
    isInvalidated ||
    (alwaysCurrent && (query.fetchStatus !== "idle" || query.isError));
  const isOffline = useOffline();
  const isSlow = useDelayedPending(isUpdating && query.isFetching, SLOW_MS);
  const trouble: Trouble =
    !isUpdating || isGone
      ? null
      : isOffline
        ? "offline"
        : query.isError && !query.isFetching
          ? "failed"
          : isSlow
            ? "slow"
            : null;

  return {
    data: isCurrent ? query.data : (lastInCache ?? last.data),
    dataKey: isCurrent ? options.queryKey : last.key,
    isUpdating,
    trouble,
    retry: query.refetch as () => Promise<{ isError: boolean }>,
    isGone,
  };
}
