"use client";

import { useMemo } from "react";
import {
  HydrationBoundary,
  useQueryClient,
  type DehydratedState,
} from "@tanstack/react-query";

/**
 * Hands the figures a page was loaded with to the client's cache, where it has
 * none yet. Every page uses this and not `HydrationBoundary` itself.
 *
 * The router keeps the loaded page and mounts it again on every return to it,
 * figures included. `HydrationBoundary` would then compare the server's clock
 * with the device's, and on a device running behind put figures from before a
 * save back over the current ones.
 */
export function PageFigures({
  state,
  children,
}: {
  state: DehydratedState;
  children: React.ReactNode;
}) {
  const queryClient = useQueryClient();
  const missing = useMemo(
    () => ({
      ...state,
      queries: state.queries.filter(
        ({ queryKey }) => queryClient.getQueryData(queryKey) === undefined
      ),
    }),
    [queryClient, state]
  );
  return <HydrationBoundary state={missing}>{children}</HydrationBoundary>;
}
