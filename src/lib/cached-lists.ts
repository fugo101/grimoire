import type { QueryClient } from "@tanstack/react-query";

type Row = { id: string };

/**
 * Puts what the server has just confirmed into every cached list under `key`,
 * so that the screen need not wait for the list to be fetched again: a deleted
 * row goes, a stored one takes the place of the old or comes first. Call
 * `markOutdated()` after it for what else has changed.
 *
 * A read on its way is given up first. TanStack Query would otherwise undo this
 * when that read is cancelled.
 */
async function change(
  queryClient: QueryClient,
  key: string,
  next: (rows: Row[]) => Row[]
): Promise<void> {
  await queryClient.cancelQueries({ queryKey: [key] });
  // Under one key there can be other things than lists.
  queryClient.setQueriesData<unknown>(
    { queryKey: [key] },
    (current: unknown) => (Array.isArray(current) ? next(current) : current)
  );
}

export const dropFromCache = (
  queryClient: QueryClient,
  key: string,
  id: string
) => change(queryClient, key, (rows) => rows.filter((row) => row.id !== id));

/**
 * For an edit whose outcome is known without the server handing it back. Only
 * where the row already is: which other lists it now belongs to is for the
 * server to say. Without this, a row opened again before the list is fetched
 * would start from the old values, and saving it would bring them back.
 */
export const mergeInCache = <T extends Row>(
  queryClient: QueryClient,
  key: string,
  saved: T
) =>
  change(queryClient, key, (rows) =>
    rows.map((row) => (row.id === saved.id ? { ...row, ...saved } : row))
  );

export const putInCache = <T extends Row>(
  queryClient: QueryClient,
  key: string,
  stored: T
) =>
  change(queryClient, key, (rows) =>
    rows.some((row) => row.id === stored.id)
      ? rows.map((row) => (row.id === stored.id ? stored : row))
      : [stored, ...rows]
  );
