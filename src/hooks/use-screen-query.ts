import { useState, useSyncExternalStore } from "react";
import {
  hashKey,
  keepPreviousData,
  useQuery,
  useQueryClient,
  type DefaultError,
  type QueryKey,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { ApiNotFoundError } from "@/lib/api";

/**
 * A screen's figures, and whether they may be read as current.
 *
 * What is in the cache is shown at once and refreshed behind when it is old.
 * `isUpdating` is for the figures that must not pass for the answer meanwhile:
 * those of the month or filter before, and those a save has just made wrong.
 * Under `alwaysCurrent` that is every figure still being fetched again, for a
 * reader who cannot know that they changed.
 *
 * `dataKey` is the query key the figures belong to, which runs behind the one
 * asked for: name a period beside them from this and not from the URL.
 *
 * With nothing to show, `data` is undefined. A failure then goes to the error
 * page, except for what is gone, which only the screen can put into words.
 */
export function useScreenQuery<TData, TKey extends QueryKey>(
  options: UseQueryOptions<TData, DefaultError, TData, TKey>,
  { alwaysCurrent = false }: { alwaysCurrent?: boolean } = {}
) {
  const queryClient = useQueryClient();
  const query = useQuery({
    ...options,
    placeholderData: keepPreviousData as never,
    throwOnError: (error, { state }) =>
      state.data === undefined && !(error instanceof ApiNotFoundError),
  });
  const isCurrent = query.data !== undefined && !query.isPlaceholderData;

  // State set while rendering, React's way of keeping what the last one was.
  const [dataKey, setDataKey] = useState(options.queryKey);
  if (isCurrent && hashKey(dataKey) !== hashKey(options.queryKey))
    setDataKey(options.queryKey);

  // Not part of the result, so it is subscribed to and not merely read.
  const readInvalidated = () =>
    queryClient.getQueryState(options.queryKey)?.isInvalidated ?? false;
  const isInvalidated = useSyncExternalStore(
    (onChange) => queryClient.getQueryCache().subscribe(onChange),
    readInvalidated,
    readInvalidated
  );
  return {
    data: query.data,
    dataKey: isCurrent ? options.queryKey : dataKey,
    isUpdating:
      query.isPlaceholderData ||
      isInvalidated ||
      (alwaysCurrent && query.isFetching),
    isLoading: query.data === undefined,
    isGone: query.error instanceof ApiNotFoundError,
  };
}
