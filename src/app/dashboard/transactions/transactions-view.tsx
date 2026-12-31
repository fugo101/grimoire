"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { NetworkNotice } from "@/components/network-notice";
import { HeadlineAmount } from "@/components/amount";
import { EmptyNote } from "@/components/empty-note";
import { LoadingStatus } from "@/components/loading-status";
import { FigureLabel } from "@/components/updating";
import { Button } from "@/components/ui/button";
import { Ledger, LedgerSkeleton } from "@/features/transactions/ledger";
import { PeriodChart } from "@/features/transactions/period-chart";
import { TransactionFilters } from "@/features/transactions/transaction-filters";
import { useScreenQuery } from "@/hooks/use-screen-query";
import { useToday } from "@/hooks/use-today";
import { showSearch, useUrlSearch } from "@/hooks/use-url-search";
import {
  firstMonthQueryOptions,
  fundingSourcesQueryOptions,
  purposesQueryOptions,
  transactionsQueryOptions,
} from "@/lib/query-options";
import {
  readTransactionSearch,
  transactionsHref,
  type TransactionSearch,
} from "@/lib/search-params";
import { cn } from "@/lib/utils";

export function TransactionsView() {
  const t = useTranslations("transactions");
  const today = useToday();
  const search = useUrlSearch(readTransactionSearch);
  const rangeRef = useRef<HTMLButtonElement>(null);
  const { data: purposes = [] } = useScreenQuery(purposesQueryOptions());
  const { data: fundingSources = [] } = useScreenQuery(
    fundingSourcesQueryOptions()
  );
  const first = useScreenQuery(firstMonthQueryOptions());
  const firstMonth = first.data ?? null;
  const list = useScreenQuery(transactionsQueryOptions(search));
  const [, shown] = list.dataKey;
  // Undefined on a first visit. The empty list and the chart ask for the
  // ledger's first month as well.
  const transactions = first.data === undefined ? undefined : list.data;
  const isUpdating = list.isUpdating || !transactions;
  const trouble = list.trouble ?? (transactions ? null : first.trouble);

  const total = transactions?.reduce((sum, tx) => sum + tx.amount, 0);

  const navigate = (next: TransactionSearch) =>
    showSearch(transactionsHref(next));

  const isNarrowed = Boolean(shown.purpose || shown.fundingSource);

  return (
    <>
      <LoadingStatus isLoading={!transactions} />
      <NetworkNotice of={[list, first]} />
      <div
        aria-busy={isUpdating}
        className={cn(
          "flex flex-col gap-gap",
          transactions && isUpdating && "outdated"
        )}
      >
        <div
          className={cn(
            "grid grid-cols-[minmax(0,1fr)] gap-gap",
            transactions?.length !== 0 && "desk:grid-cols-2"
          )}
        >
          <div className="@container flex flex-col justify-between gap-3 panel">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="text-[1.375rem] desk:text-[1.625rem]">
                {t("title")}
              </h1>
              <div aria-live="polite" className="ml-auto text-right">
                <p className="text-small text-muted-foreground">
                  <FigureLabel isUpdating={isUpdating} trouble={trouble}>
                    {t(isNarrowed ? "totalFiltered" : "total")}
                  </FigureLabel>
                </p>
                <HeadlineAmount value={total} scale="ledger" />
              </div>
            </div>
            <TransactionFilters
              search={search}
              purposes={purposes}
              fundingSources={fundingSources}
              firstMonth={firstMonth}
              rangeRef={rangeRef}
              onChange={(next) => navigate({ ...search, ...next })}
            />
          </div>

          {transactions?.length !== 0 && (
            <PeriodChart
              title={t("chart.shortTitle")}
              transactions={transactions}
              fromMonth={(transactions ? shown : search).fromMonth}
              toMonth={(transactions ? shown : search).toMonth}
              firstMonth={firstMonth}
              today={today}
              isUpdating={isUpdating}
              trouble={trouble}
            />
          )}
        </div>

        {!transactions ? (
          <LedgerSkeleton />
        ) : (
          <Ledger
            transactions={transactions}
            purposes={purposes}
            fundingSources={fundingSources}
            fallbackFocus={rangeRef}
            empty={
              <EmptyNote
                title={t(firstMonth ? "noMatch" : "emptyTitle")}
                text={firstMonth ? undefined : t("emptyDescription")}
              >
                {firstMonth && (
                  <Button
                    onClick={() => {
                      // This button goes away with the empty state it is in.
                      rangeRef.current?.focus();
                      navigate({});
                    }}
                  >
                    {t("clearFilter")}
                  </Button>
                )}
              </EmptyNote>
            }
          />
        )}
      </div>
    </>
  );
}
