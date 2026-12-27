"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { HeadlineAmount } from "@/components/amount";
import { EmptyNote } from "@/components/empty-note";
import { Button } from "@/components/ui/button";
import { Ledger } from "@/features/transactions/ledger";
import { PeriodChart } from "@/features/transactions/period-chart";
import { TransactionFilters } from "@/features/transactions/transaction-filters";
import { useDelayedPending } from "@/hooks/use-delayed-pending";
import {
  firstMonthQueryOptions,
  fundingSourcesQueryOptions,
  purposesQueryOptions,
  transactionsQueryOptions,
} from "@/lib/query-options";
import { transactionsHref, type TransactionSearch } from "@/lib/search-params";
import { cn } from "@/lib/utils";

export function TransactionsView({
  search,
  today,
}: {
  search: TransactionSearch;
  today: string;
}) {
  const t = useTranslations("transactions");
  const router = useRouter();
  const rangeRef = useRef<HTMLButtonElement>(null);
  const [isPending, startTransition] = useTransition();
  const showPending = useDelayedPending(isPending);
  const { data: purposes } = useSuspenseQuery(purposesQueryOptions());
  const { data: fundingSources } = useSuspenseQuery(
    fundingSourcesQueryOptions()
  );
  const { data: transactions } = useSuspenseQuery(
    transactionsQueryOptions(search)
  );
  const { data: firstMonth } = useSuspenseQuery(firstMonthQueryOptions());

  const total = transactions.reduce((sum, tx) => sum + tx.amount, 0);

  // Non-shallow: a real router.push is what makes this page's server
  // component (and therefore its own prefetch) rerun under the new key —
  // there is no shallow-routing primitive in the App Router that also does
  // that.
  function navigate(next: TransactionSearch) {
    startTransition(() => {
      router.push(transactionsHref(next), { scroll: false });
    });
  }

  const isNarrowed = Boolean(search.purpose || search.fundingSource);

  return (
    <div
      aria-busy={showPending}
      className={cn(
        "flex flex-col gap-gap transition-opacity",
        showPending && "opacity-60"
      )}
    >
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)] gap-gap",
          transactions.length > 0 && "desk:grid-cols-2"
        )}
      >
        <div className="@container flex flex-col justify-between gap-3 panel">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-[1.375rem] desk:text-[1.625rem]">
              {t("title")}
            </h1>
            <div aria-live="polite" className="ml-auto text-right">
              <p className="text-small text-muted-foreground">
                {t(isNarrowed ? "totalFiltered" : "total")}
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

        {transactions.length > 0 && (
          <PeriodChart
            title={t("chart.shortTitle")}
            transactions={transactions}
            fromMonth={search.fromMonth}
            toMonth={search.toMonth}
            firstMonth={firstMonth}
            today={today}
          />
        )}
      </div>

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
    </div>
  );
}
