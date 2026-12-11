"use client";

import { useMemo, useOptimistic, useTransition } from "react";
import type { Route } from "next";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ThemeToggle } from "@/components/theme-toggle";
import { PurposeBreakdown } from "@/features/overview/purpose-breakdown";
import { DimensionChips } from "@/features/dimensions/dimension-chips";
import {
  FUNDING_SOURCE_COPY,
  PURPOSE_COPY,
} from "@/features/dimensions/dimension-copy";
import { ExpenseChartCard } from "@/features/transactions/expense-chart-card";
import { PublicMonthStepper } from "@/features/public-report/public-month-stepper";
import { PublicTotalCard } from "@/features/public-report/public-total-card";
import { PublicTransactionList } from "@/features/public-report/public-transaction-list";
import { useThemePreference } from "@/app/theme-context";
import { useDelayedPending } from "@/hooks/use-delayed-pending";
import { useMediaQuery } from "@/hooks/use-media-query";
import { publicReportQueryOptions } from "@/lib/query-options";
import { rollUpByPurpose } from "@/lib/roll-up";
import {
  toSearchString,
  type PublicReportUrlSearch,
} from "@/lib/search-params";
import type {
  DimensionOption,
  PurposeOption,
  TransactionTableRow,
} from "@/lib/types";
import type { ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { PublicShell } from "./public-shell";

const PublicExpenseChartPlot = dynamic(
  () =>
    import("@/features/transactions/expense-chart").then(
      (module) => module.ExpenseChartPlot
    ),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden
        className="h-[220px] rounded-md bg-muted motion-safe:animate-pulse sm:h-[280px]"
      />
    ),
  }
);

const FILTER_CHIP_CLASS =
  "h-auto min-h-12 max-w-full py-2 wrap-anywhere whitespace-normal md:h-auto md:min-h-11";

function buildHref(code: string, next: Partial<PublicReportUrlSearch>): Route {
  const qs = toSearchString(next);
  // Non-literal string: typedRoutes can't validate a query-string-bearing
  // href against its route table, so this is the documented escape hatch.
  return (qs ? `/p/${code}?${qs}` : `/p/${code}`) as Route;
}

export function PublicReportView({
  code,
  search,
}: {
  code: string;
  search: PublicReportUrlSearch;
}) {
  const themePreference = useThemePreference();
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
   * stale `?purpose=` is not a filter, and the chips must agree: "Tất cả"
   * pressed, not a stale chip claiming a narrowing that is not happening.
   * `fundingSource` is different: the server honours any value (it can only
   * narrow), so a stale one really does filter to nothing and is passed
   * through for the chips to flag.
   */
  const purpose = report.filterPurposes.some((p) => p.id === search.purpose)
    ? search.purpose
    : undefined;

  return (
    <PublicShell>
      <ReportBody
        linkName={report.linkName}
        transactions={report.transactions}
        total={report.total}
        previousTotal={report.previousTotal}
        filterPurposes={report.filterPurposes}
        filterFundingSources={report.filterFundingSources}
        month={targetMonth}
        purpose={purpose}
        fundingSource={search.fundingSource}
        transactionListKey={toSearchString(search)}
        themePreference={themePreference}
        isPending={isPending}
        showPending={showPending}
        onMonthChange={(next) =>
          navigate(
            { fromMonth: next ?? undefined, toMonth: next ?? undefined },
            next
          )
        }
        onPurposeChange={(next) => navigate({ purpose: next ?? undefined })}
        onFundingSourceChange={(next) =>
          navigate({ fundingSource: next ?? undefined })
        }
      />
    </PublicShell>
  );
}

function ReportBody({
  linkName,
  transactions,
  total,
  previousTotal,
  filterPurposes,
  filterFundingSources,
  month,
  purpose,
  fundingSource,
  transactionListKey,
  onMonthChange,
  onPurposeChange,
  onFundingSourceChange,
  themePreference,
  isPending,
  showPending,
}: {
  linkName: string | null;
  transactions: TransactionTableRow[];
  total: number;
  previousTotal: number | null;
  filterPurposes: PurposeOption[];
  filterFundingSources: DimensionOption[];
  month: string | null;
  purpose: string | undefined;
  fundingSource: string | undefined;
  transactionListKey: string;
  onMonthChange: (month: string | null) => void;
  onPurposeChange: (purpose: string | null) => void;
  onFundingSourceChange: (fundingSource: string | null) => void;
  themePreference: ThemePreference;
  isPending: boolean;
  showPending: boolean;
}) {
  const t = useTranslations();
  const isWide = useMediaQuery("(min-width: 768px)");

  /**
   * Rolled up in the browser — every row already carries both dimensions by
   * id and by name, so no server work is needed — through the same
   * `rollUpByPurpose` the admin's overview uses, so a reader and the admin
   * never see the same rows roll up differently.
   *
   * The Funding split is shown here on purpose: ADR-0002 decided a link's
   * readers may see how much of a cost was covered rather than self-paid.
   */
  const byPurpose = useMemo(
    () => rollUpByPurpose(transactions),
    [transactions]
  );

  return (
    <div
      aria-busy={showPending}
      className={cn(
        "space-y-6 transition-opacity",
        showPending && "opacity-60"
      )}
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight wrap-anywhere">
            {linkName || t("publicReport.defaultTitle")}
          </h1>
          <p className="text-muted-foreground">
            {t("publicReport.sharedWithYou")}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-muted-foreground">
            {t("common.theme.label")}
          </span>
          <ThemeToggle
            themePreference={themePreference}
            buttonClassName="md:size-11"
          />
        </div>
      </header>

      <PublicMonthStepper
        month={month}
        pending={isPending}
        onChange={onMonthChange}
      />

      <PublicTotalCard
        total={total}
        previousTotal={previousTotal}
        count={transactions.length}
      />

      {/*
       * The same two chip rows as the dashboard, so whoever the admin shares
       * this with sees something the admin can explain over the phone.
       *
       * Purposes: exactly the ones this link was given. Whatever is picked is
       * intersected server-side with the link's own scope, so a hand-edited
       * URL cannot widen it — that is the security boundary (ADR-0002).
       *
       * Funding Sources: the pots that paid for those Purposes. This is a view
       * filter, not scope (ADR-0002, amendment): it can only narrow what the
       * reader already sees, so it needs no intersection.
       *
       * A row is hidden when there is nothing to choose between — with one
       * exception. A `fundingSource` in the URL is honoured by the server
       * whatever it names, so a one-pot link plus a stale value would show an
       * empty report with no visible filter and no tap to clear it. The row
       * therefore also shows whenever a value is set, so the stale chip can
       * say what is happening and clear it. `purpose` needs no such rule: an
       * out-of-scope value is already dropped above.
       */}
      {filterPurposes.length > 1 && (
        <DimensionChips
          options={filterPurposes}
          value={purpose ?? null}
          onChange={onPurposeChange}
          copy={PURPOSE_COPY}
          chipClassName={FILTER_CHIP_CLASS}
        />
      )}
      {(filterFundingSources.length > 1 || fundingSource) && (
        <DimensionChips
          options={filterFundingSources}
          value={fundingSource ?? null}
          onChange={onFundingSourceChange}
          copy={FUNDING_SOURCE_COPY}
          chipClassName={FILTER_CHIP_CLASS}
        />
      )}

      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <div className="min-w-0 space-y-6">
          <PurposeBreakdown items={byPurpose} total={total} wrapNames />

          {/*
           * Open from md, where there is room beside the list; closed on a
           * phone, where an open chart pushes the entries off screen and its
           * code (recharts) is only downloaded once the reader asks for it.
           */}
          <ExpenseChartCard collapsible defaultOpen={isWide}>
            {(granularity) => (
              <PublicExpenseChartPlot
                transactions={transactions}
                granularity={granularity}
              />
            )}
          </ExpenseChartCard>
        </div>

        <section className="min-w-0 space-y-3">
          <h2 className="font-semibold tracking-tight">
            {t("publicReport.transactionsHeading")}
          </h2>
          <PublicTransactionList
            key={transactionListKey}
            transactions={transactions}
          />
        </section>
      </div>
    </div>
  );
}
