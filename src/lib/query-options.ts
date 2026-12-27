import { queryOptions } from "@tanstack/react-query";
import { fetchJson } from "@/lib/api";
import {
  toOverviewSearchParams,
  toPublicReportRequestParams,
  toSearchParams,
  type PublicReportUrlSearch,
  type TransactionSearch,
} from "@/lib/search-params";
import type { FundingSource } from "@/lib/db/schema";
import type { ShareLinkWithPurposes } from "@/lib/db/queries";
import type {
  OverviewData,
  PublicReport,
  PurposeListItem,
  TransactionRow,
} from "@/lib/types";

/**
 * Query keys double as the invalidation map that replaces revalidatePath.
 * `transactions` is keyed by filters, so invalidating the bare ["transactions"]
 * prefix clears every filter combination — matching what
 * revalidatePath("/dashboard") used to do.
 *
 * Every `queryFn` below fetches its matching `app/api/*` Route Handler — see
 * `src/lib/api.ts` for why, and why an RSC page's own prefetch calls the
 * underlying server function directly instead of going through these.
 * `sessionQueryOptions`/`themeQueryOptions` are gone: the App Router reads
 * both directly, server-side, on every navigation (`readSession()` in
 * `app/dashboard/layout.tsx`, `cookies()` in the root layout) — there is no
 * client round-trip left for either to save.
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
    queryFn: () => fetchJson<PurposeListItem[]>("/api/purposes"),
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
 * Keyed by month so stepping back and forth is instant after the first visit.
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
      fetchJson<PublicReport | null>(
        "/api/public-report",
        toPublicReportRequestParams(code, search)
      ),
  });
