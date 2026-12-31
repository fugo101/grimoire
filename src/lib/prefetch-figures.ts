import type {
  FetchQueryOptions,
  QueryClient,
  QueryKey,
} from "@tanstack/react-query";

/**
 * Fetches figures nobody is looking at yet. A failure leaves nothing behind:
 * TanStack Query does not ask again for a query that failed with no data under
 * `throwOnError`, so the visit it was meant to speed up would open on the error
 * page, however long ago the network came back.
 */
export async function prefetchFigures<TData, TKey extends QueryKey>(
  queryClient: QueryClient,
  options: FetchQueryOptions<TData, Error, TData, TKey>
): Promise<void> {
  await queryClient.prefetchQuery(options);
  const query = queryClient
    .getQueryCache()
    .find({ queryKey: options.queryKey, exact: true });
  if (
    query?.state.status === "error" &&
    query.state.data === undefined &&
    query.getObserversCount() === 0
  )
    queryClient.getQueryCache().remove(query);
}
