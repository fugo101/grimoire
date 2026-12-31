import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import {
  getFirstMonth,
  getFundingSources,
  getPurposes,
  getTransactions,
} from "@/lib/db/queries";
import { getToday } from "@/lib/format";
import { getQueryClient } from "@/lib/query-client";
import {
  firstMonthQueryOptions,
  fundingSourcesQueryOptions,
  purposesQueryOptions,
  transactionsQueryOptions,
} from "@/lib/query-options";
import { readTransactionSearch } from "@/lib/search-params";
import { requirePageSession } from "@/server/auth-guard";
import { TransactionsView } from "./transactions-view";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePageSession();
  const raw = await searchParams;
  const search = readTransactionSearch(raw);

  const queryClient = getQueryClient();
  // Direct db.queries.ts calls, not `/api/*` fetches — see the plan's
  // self-fetch note in src/lib/query-options.ts's header comment.
  const [purposes, fundingSources, transactions, firstMonth] =
    await Promise.all([
      getPurposes(),
      getFundingSources(),
      getTransactions(search),
      getFirstMonth(),
    ]);
  queryClient.setQueryData(purposesQueryOptions().queryKey, purposes);
  queryClient.setQueryData(
    fundingSourcesQueryOptions().queryKey,
    fundingSources
  );
  queryClient.setQueryData(
    transactionsQueryOptions(search).queryKey,
    transactions
  );
  queryClient.setQueryData(firstMonthQueryOptions().queryKey, firstMonth);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TransactionsView search={search} today={getToday()} />
    </HydrationBoundary>
  );
}
