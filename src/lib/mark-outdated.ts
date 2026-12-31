import type { QueryClient } from "@tanstack/react-query";

/**
 * After a write: everything under these keys is out of date, and what is on
 * screen is fetched again. Resolves once it is marked and does not wait for the
 * new figures: whatever was saved is saved, and its sheet can close. The one
 * way to say so, and never `invalidateQueries` alone.
 *
 * A read may have been answered by the server before the write and still be on
 * its way. Left alone it would arrive afterwards, clear the mark and pass for
 * current, so it is given up first. TanStack Query does that by itself only for
 * a query on screen that already has data.
 */
export async function markOutdated(
  queryClient: QueryClient,
  ...keys: string[]
): Promise<void> {
  await Promise.all(
    keys.map((key) => queryClient.cancelQueries({ queryKey: [key] }))
  );
  for (const key of keys)
    void queryClient.invalidateQueries({ queryKey: [key] });
}
