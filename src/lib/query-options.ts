import { queryOptions } from "@tanstack/react-query";
import { fetchJson } from "@/lib/api";
import {
  toOverviewSearchParams,
  toPublicReportRequestParams,
  toSearchParams,
  type PublicReportUrlSearch,
  type TransactionSearch,
} from "@/lib/search-params";
import type { FundingSource, Purpose } from "@/lib/db/schema";
import type { ShareLinkWithPurposes } from "@/lib/db/queries";
import type { OverviewData, PublicReport, TransactionRow } from "@/lib/types";

/**
 * Query keys double as the invalidation map that replaces revalidatePath.
 * `transactions` is keyed by filters, so invalidating the bare ["transactions"]
 * prefix clears every filter combination — matching what
 * revalidatePath("/dashboard") used to do.
 *
 * Every `queryFn` below fetches its matching `app/api/*` Route Handler — see
 * `src/lib/api.ts` for why. A page that is being loaded calls the underlying
 * server function directly instead, and seeds these keys with the answer.
 * `sessionQueryOptions`/`themeQueryOptions` are gone, with no client round-trip
 * left for either to save: each dashboard page checks the session on the server
 * (`requirePageSession()`), and the root layout reads the theme from its cookie
 * when the document is rendered.
 *
 * The paths below are plain strings that no compiler checks, so
 * `route-targets.test.ts` asserts each one resolves to a real `route.ts`. A
 * renamed route would otherwise fail only at runtime, and only on the client
 * half — an RSC prefetch calls the query function directly and would still
 * render, which reads as a hydration bug rather than a dead route.
 */
export const purposesQueryOptions = () =>
  queryOptions({
    queryKey: ["purposes"] as const,
    queryFn: () => fetchJson<Purpose[]>("/api/purposes"),
  });

/** The second dimension. Independent of Purposes, and keyed separately. */
export const fundingSourcesQueryOptions = () =>
  queryOptions({
    queryKey: ["fundingSources"] as const,
    queryFn: () => fetchJson<FundingSource[]>("/api/funding-sources"),
  });

export const transactionsQueryOptions = (search: TransactionSearch) =>
  queryOptions({
    queryKey: ["transactions", search] as const,
    queryFn: () =>
      fetchJson<TransactionRow[]>("/api/transactions", toSearchParams(search)),
  });

/** Under the `transactions` prefix, so every mutation refreshes it as well. */
export const firstMonthQueryOptions = () =>
  queryOptions({
    queryKey: ["transactions", "firstMonth"] as const,
    queryFn: () => fetchJson<string | null>("/api/transactions/first-month"),
  });

/**
 * Keyed by month, so that one seen before is there at once.
 * Transaction mutations invalidate the bare ["overview"] prefix, which clears
 * every month at once — the same prefix trick the transactions key relies on.
 */
export const overviewQueryOptions = (month: string) =>
  queryOptions({
    queryKey: ["overview", month] as const,
    queryFn: () =>
      fetchJson<OverviewData>(
        "/api/overview",
        toOverviewSearchParams({ month })
      ),
  });

export const shareLinksQueryOptions = () =>
  queryOptions({
    queryKey: ["shareLinks"] as const,
    queryFn: () => fetchJson<ShareLinkWithPurposes[]>("/api/share-links"),
  });

export const publicReportQueryOptions = (
  code: string,
  search: PublicReportUrlSearch
) =>
  queryOptions({
    queryKey: ["publicReport", code, search] as const,
    queryFn: () =>
      fetchJson<PublicReport>(
        "/api/public-report",
        toPublicReportRequestParams(code, search)
      ),
    // Its reader must never be shown figures that have changed: every step
    // asks again. The page itself has only just been answered.
    staleTime: 0,
    refetchOnMount: false,
  });
