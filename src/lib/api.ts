import { VERSION_HEADER } from "@/lib/app-version";
import { noteServerVersion } from "@/lib/version-skew";

export class ApiUnauthorizedError extends Error {
  constructor() {
    super("Unauthorized");
    this.name = "ApiUnauthorizedError";
  }
}

/** What was asked for does not exist, or no longer: asking again is no use. */
export class ApiNotFoundError extends Error {
  constructor() {
    super("Not found");
    this.name = "ApiNotFoundError";
  }
}

/**
 * Shared client for every Route Handler read. Only ever called from the
 * browser: `query-options.ts`'s `queryFn`s run there exclusively — RSC pages
 * prefetch by calling the underlying `lib/db/queries.ts` / `server/*.queries.ts`
 * function directly instead of going through this, since a Server Component
 * calling this would be a self-fetch back to the same server rather than a
 * plain function call.
 *
 * `params` comes from `search-params.ts`, never built inline: that module is
 * where each parameter's name is written, for this request and for the page
 * that reads the same URL.
 *
 * Every response's `X-App-Version` goes to `noteServerVersion` first — before
 * the status checks, because an error response from the new build still says
 * which build it is. This is the whole detection mechanism for a stale PWA:
 * TanStack Query's refetch-on-focus makes the request, this reads the header.
 */
export async function fetchJson<T>(
  path: string,
  params?: URLSearchParams
): Promise<T> {
  const qs = params?.toString();
  const res = await fetch(qs ? `${path}?${qs}` : path);
  noteServerVersion(res.headers.get(VERSION_HEADER));
  if (res.status === 401) throw new ApiUnauthorizedError();
  if (res.status === 404) throw new ApiNotFoundError();
  if (!res.ok) {
    throw new Error(`${path} responded with ${res.status}`);
  }
  return res.json() as Promise<T>;
}
