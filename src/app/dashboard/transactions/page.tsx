import { dehydrate } from "@tanstack/react-query";
import { PageFigures } from "@/components/page-figures";
import {
  getFirstMonth,
  getFundingSources,
  getPurposes,
  getTransactions,
} from "@/lib/db/queries";
import { getQueryClient } from "@/lib/query-client";
import {
  firstMonthQueryOptions,
  fundingSourcesQueryOptions,
  purposesQueryOptions,
  transactionsQueryOptions,
} from "@/lib/query-options";
import { readTransactionSearch } from "@/lib/search-params";
import { requirePageSession } from "@/server/auth-guard";
import { isPageLoad } from "@/server/page-load";
import { TransactionsView } from "./transactions-view";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePageSession();

  const queryClient = getQueryClient();
  if (await isPageLoad()) {
    const raw = await searchParams;
    const search = readTransactionSearch(raw);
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
  }

  return (
    <PageFigures state={dehydrate(queryClient)}>
      <TransactionsView />
    </PageFigures>
  );
}
