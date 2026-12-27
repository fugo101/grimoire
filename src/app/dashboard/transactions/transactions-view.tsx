"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { Ornament } from "@/components/ornament";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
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

  return (
    <div
      aria-busy={showPending}
      className={cn("transition-opacity", showPending && "opacity-60")}
    >
      <div className="book:grid book:grid-cols-[48%_49%] book:items-start book:justify-between book:gap-y-4 spread:grid-cols-[45%_50%]">
        <div className="@container text-center book:text-left">
          <h1 className="mb-1.5 text-2xl book:mb-3 book:text-[1.75rem]">
            {t("title")}
          </h1>
          <div aria-live="polite">
            <p className="inline-flex items-center gap-2.5 text-sm text-muted-foreground book:text-[0.9375rem]">
              {t("total")}
              <Ornament className="h-4 w-13 text-brand max-book:hidden" />
            </p>
            <Amount
              value={total}
              className={cn(
                "block leading-[1.32] font-semibold tracking-[-0.038em] text-brand",
                total >= 1e9
                  ? "text-[min(2.75rem,10.5cqi)] book:text-[min(2.375rem,11cqi)]"
                  : total >= 1e8
                    ? "text-[min(3rem,11.5cqi)] book:text-[min(2.5rem,12cqi)]"
                    : "text-[min(3rem,11.5cqi)] book:text-[min(2.75rem,13cqi)]"
              )}
            />
          </div>
        </div>

        <div className="mt-4 mb-1.5 book:col-start-1 book:m-0">
          <TransactionFilters
            search={search}
            purposes={purposes}
            fundingSources={fundingSources}
            firstMonth={firstMonth}
            rangeRef={rangeRef}
            onChange={(next) => navigate({ ...search, ...next })}
          />
        </div>

        <div className="book:col-start-2 book:row-span-2 book:row-start-1 book:self-end">
          <PeriodChart
            transactions={transactions}
            fromMonth={search.fromMonth}
            toMonth={search.toMonth}
            firstMonth={firstMonth}
            today={today}
          />
        </div>
      </div>

      {transactions.length > 0 ? (
        <Ledger
          transactions={transactions}
          purposes={purposes}
          fundingSources={fundingSources}
        />
      ) : (
        <Empty className="mt-3.5 rounded-none border-t border-solid py-8 book:mt-4.5">
          <EmptyHeader>
            <EmptyTitle>{t(firstMonth ? "noMatch" : "emptyTitle")}</EmptyTitle>
            {!firstMonth && (
              <EmptyDescription>{t("emptyDescription")}</EmptyDescription>
            )}
          </EmptyHeader>
          {firstMonth && (
            <EmptyContent>
              <Button
                variant="link"
                className="underline"
                onClick={() => {
                  // This button goes away with the empty state it is in.
                  rangeRef.current?.focus();
                  navigate({});
                }}
              >
                {t("clearFilter")}
              </Button>
            </EmptyContent>
          )}
        </Empty>
      )}
    </div>
  );
}
