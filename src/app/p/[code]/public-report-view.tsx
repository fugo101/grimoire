"use client";

import { useOptimistic, useRef, useTransition } from "react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  FUNDING_SOURCE_COPY,
  PURPOSE_COPY,
} from "@/features/dimensions/dimension-copy";
import { PublicFilter } from "@/features/public-report/public-filter";
import { PublicMonthStepper } from "@/features/public-report/public-month-stepper";
import { PublicRanking } from "@/features/public-report/public-ranking";
import { PublicTotal } from "@/features/public-report/public-total";
import { PublicTransactionList } from "@/features/public-report/public-transaction-list";
import { PeriodChart } from "@/features/transactions/period-chart";
import { useThemePreference } from "@/app/theme-context";
import { useDelayedPending } from "@/hooks/use-delayed-pending";
import { markLookup } from "@/lib/purpose-marks";
import { publicReportQueryOptions } from "@/lib/query-options";
import { rollUpByPurpose } from "@/lib/roll-up";
import {
  toSearchString,
  type PublicReportUrlSearch,
} from "@/lib/search-params";
import { cn } from "@/lib/utils";
import { PublicShell } from "./public-shell";

function buildHref(code: string, next: Partial<PublicReportUrlSearch>): Route {
  const qs = toSearchString(next);
  // Non-literal string: typedRoutes can't validate a query-string-bearing
  // href against its route table, so this is the documented escape hatch.
  return (qs ? `/p/${code}?${qs}` : `/p/${code}`) as Route;
}

export function PublicReportView({
  code,
  search,
  today,
}: {
  code: string;
  search: PublicReportUrlSearch;
  /** The day in Vietnam, whatever the reader's own clock says. */
  today: string;
}) {
  const t = useTranslations();
  const themePreference = useThemePreference();
  const totalRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const showPending = useDelayedPending(isPending);
  const { data: report } = useSuspenseQuery(
    publicReportQueryOptions(code, search)
  );

  // A single month is expressed as fromMonth === toMonth, which keeps the
  // URL contract unchanged and means the server needs no new search
  // parameter.
  const month =
    search.fromMonth && search.fromMonth === search.toMonth
      ? search.fromMonth
      : null;
  const [targetMonth, setTargetMonth] = useOptimistic(month);

  // The page's own `getPublicReport` call already resolves `notFound()` for
  // a missing report before this component ever renders — this guard is for
  // types, since `useSuspenseQuery`'s type is `PublicReport | null`.
  if (!report) return null;

  function navigate(
    next: Partial<PublicReportUrlSearch>,
    nextMonth?: string | null
  ) {
    startTransition(() => {
      if (nextMonth !== undefined) setTargetMonth(nextMonth);
      router.push(buildHref(code, { ...search, ...next }), {
        scroll: false,
      });
    });
  }

  /**
   * The server intersects `purpose` with the link's scope and falls back to
   * the *whole* scope when the value is outside it — so an out-of-scope or
   * stale `?purpose=` is not a filter, and the button must agree: "Tất cả",
   * not a stale value claiming a narrowing that is not happening.
   * `fundingSource` is different: the server honours any value (it can only
   * narrow), so a stale one really does filter to nothing and is passed
   * through for its button to flag.
   */
  const purpose = report.filterPurposes.some((p) => p.id === search.purpose)
    ? search.purpose
    : undefined;

  const { transactions, total } = report;
  const markOf = markLookup(report.filterPurposes);
  // The same roll-up as the dashboard's overview, over rows that already carry
  // both dimensions, so a reader and the admin never see them add up
  // differently.
  const byPurpose = rollUpByPurpose(transactions);
  // Where the chart begins at the earliest, however far back a hand-edited URL
  // asks: a range of centuries must not become a bar for every day of them.
  const firstMonth = transactions.reduce<string | null>((first, tx) => {
    const own = tx.date.slice(0, 7);
    return first === null || own < first ? own : first;
  }, null);

  return (
    <PublicShell>
      <div
        aria-busy={showPending}
        className={cn(
          "mx-auto max-w-[38rem] transition-opacity @min-[60rem]/reader:max-w-none",
          showPending && "opacity-60"
        )}
      >
        <header className="mb-4 border-b-3 border-double pb-4 text-center @min-[60rem]/reader:mb-6 @min-[60rem]/reader:pb-5.5">
          <h1 className="text-2xl @min-[60rem]/reader:text-[1.75rem]">
            {report.linkName || t("publicReport.defaultTitle")}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {t("publicReport.sharedWithYou")}
          </p>
        </header>

        <div className="@min-[60rem]/reader:grid @min-[60rem]/reader:grid-cols-[44%_51%] @min-[60rem]/reader:grid-rows-[min-content_1fr] @min-[60rem]/reader:items-start @min-[60rem]/reader:justify-between">
          <section className="@container">
            <PublicMonthStepper
              month={targetMonth}
              current={today.slice(0, 7)}
              pending={isPending}
              onChange={(next) =>
                navigate(
                  { fromMonth: next ?? undefined, toMonth: next ?? undefined },
                  next
                )
              }
            />
            <PublicTotal
              ref={totalRef}
              total={total}
              previousTotal={report.previousTotal}
              count={transactions.length}
            />
          </section>

          <section className="@container @min-[60rem]/reader:col-start-2 @min-[60rem]/reader:row-span-2 @min-[60rem]/reader:row-start-1">
            {transactions.length > 0 ? (
              <PublicRanking items={byPurpose} total={total} markOf={markOf} />
            ) : (
              <div className="px-4 py-8 text-center text-balance">
                <h2 className="text-xl">{t("publicReport.list.emptyTitle")}</h2>
                <p className="mt-2 text-muted-foreground">
                  {t("publicReport.list.emptyDescription")}
                </p>
              </div>
            )}
          </section>

          {/*
           * Purposes: exactly the ones this link was given. Whatever is picked
           * is intersected server-side with the link's own scope, so a
           * hand-edited URL cannot widen it (ADR-0002).
           *
           * Funding Sources: the pots that paid for those Purposes. This is a
           * view filter, not scope: it can only narrow what the reader already
           * sees, so it needs no intersection.
           *
           * A filter is hidden when there is nothing to choose between, with
           * one exception. A `fundingSource` in the URL is honoured by the
           * server whatever it names, so a one-pot link plus a stale value
           * would show an empty report with no visible filter and no tap to
           * clear it. `purpose` needs no such rule: an out-of-scope value is
           * already dropped above.
           */}
          <div className="mt-3 border-t-3 border-double pt-1 empty:hidden @min-[60rem]/reader:mt-0 @min-[60rem]/reader:border-0 @min-[60rem]/reader:pt-0">
            {report.filterPurposes.length > 1 && (
              <PublicFilter
                copy={PURPOSE_COPY}
                options={report.filterPurposes}
                value={purpose}
                onChange={(next) => navigate({ purpose: next })}
                focusAfterChange={totalRef}
              />
            )}
            {(report.filterFundingSources.length > 1 ||
              search.fundingSource) && (
              <PublicFilter
                copy={FUNDING_SOURCE_COPY}
                options={report.filterFundingSources}
                value={search.fundingSource}
                onChange={(next) => navigate({ fundingSource: next })}
                focusAfterChange={totalRef}
              />
            )}
            {transactions.length > 0 && (
              <div className="mt-7">
                <PeriodChart
                  large
                  transactions={transactions}
                  fromMonth={search.fromMonth}
                  toMonth={search.toMonth}
                  firstMonth={firstMonth}
                  today={today}
                />
              </div>
            )}
          </div>
        </div>

        {transactions.length > 0 && (
          <section className="mt-8 border-t-3 border-double pt-6">
            <h2 className="pb-3 text-xl @min-[60rem]/reader:text-[1.375rem]">
              {t("publicReport.transactionsHeading")}
            </h2>
            <PublicTransactionList
              key={toSearchString(search)}
              transactions={transactions}
              markOf={markOf}
            />
          </section>
        )}
      </div>

      <footer className="mt-8">
        <ThemeToggle
          themePreference={themePreference}
          className="*:text-[1.0625rem]"
        />
      </footer>
    </PublicShell>
  );
}
