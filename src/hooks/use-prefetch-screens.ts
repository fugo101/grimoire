import { useEffect } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useToday } from "@/hooks/use-today";
import { prefetchFigures } from "@/lib/prefetch-figures";
import {
  firstMonthQueryOptions,
  overviewQueryOptions,
  shareLinksQueryOptions,
  transactionsQueryOptions,
} from "@/lib/query-options";

/**
 * Fetches, once the app is open, the figures each tab opens with, so that the
 * first visit finds them like any later one. What the screen that is open has
 * or is already asking for is not asked for twice. The Purposes and Funding
 * Sources come with the layout.
 */
export function prefetchScreens(queryClient: QueryClient, month: string) {
  void prefetchFigures(queryClient, overviewQueryOptions(month));
  void prefetchFigures(queryClient, transactionsQueryOptions({}));
  void prefetchFigures(queryClient, firstMonthQueryOptions());
  void prefetchFigures(queryClient, shareLinksQueryOptions());
}

export function usePrefetchScreens() {
  const queryClient = useQueryClient();
  const month = useToday().slice(0, 7);

  useEffect(() => prefetchScreens(queryClient, month), [queryClient, month]);
}
