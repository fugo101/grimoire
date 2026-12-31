import { useSearchParams } from "next/navigation";
import { fromURLSearchParams, type RawSearchParams } from "@/lib/search-params";

/** The screen's own part of the URL, through the parser its page uses. */
export function useUrlSearch<T>(read: (raw: RawSearchParams) => T): T {
  return read(fromURLSearchParams(useSearchParams()));
}

/**
 * Changes the search of the screen that is open, without asking the server for
 * the screen again: Next follows `history.pushState`, `useUrlSearch` reads the
 * new values, and the query they key fetches what is missing. Only for the same
 * path; another screen is a link.
 */
export function showSearch(href: string): void {
  const { pathname, search } = window.location;
  if (href !== pathname + search) window.history.pushState(null, "", href);
}
