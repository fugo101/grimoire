"use client";

import { useRef, useState } from "react";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { NetworkNotice } from "@/components/network-notice";
import { CloseInWords } from "@/components/responsive-modal";
import { ThemeButton } from "@/components/theme-button";
import {
  FUNDING_SOURCE_COPY,
  PURPOSE_COPY,
} from "@/features/dimensions/dimension-copy";
import { PublicFilter } from "@/features/public-report/public-filter";
import {
  PublicRanking,
  SHORT_RANKING,
} from "@/features/public-report/public-ranking";
import {
  PAYMENTS_ID,
  PublicSummary,
  singleMonth,
} from "@/features/public-report/public-summary";
import { PublicTransactionList } from "@/features/public-report/public-transaction-list";
import { usePinnedColumn } from "@/features/public-report/use-pinned-column";
import { PeriodChart } from "@/features/transactions/period-chart";
import { useScreenQuery } from "@/hooks/use-screen-query";
import { showSearch, useUrlSearch } from "@/hooks/use-url-search";
import { latestDay } from "@/lib/format";
import { publicReportQueryOptions } from "@/lib/query-options";
import { rollUpByPurpose } from "@/lib/roll-up";
import {
  publicReportHref,
  readPublicReportSearch,
  toSearchString,
  type PublicReportUrlSearch,
} from "@/lib/search-params";
import { cn } from "@/lib/utils";
import { PublicShell } from "./public-shell";

type ReportProps = {
  code: string;
  /** The day in Vietnam, whatever the reader's own clock says. */
  today: string;
};

export function PublicReportView(props: ReportProps) {
  return (
    <CloseInWords value={true}>
      <Report {...props} />
    </CloseInWords>
  );
}

function Report({ code, today }: ReportProps) {
  const t = useTranslations();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const asked = useUrlSearch(readPublicReportSearch);
  const query = useScreenQuery(publicReportQueryOptions(code, asked), {
    alwaysCurrent: true,
  });
  const { data: report, isUpdating, trouble, isGone } = query;
  // What the figures are of. The controls show what was asked for.
  const [, , search] = query.dataKey;
  // Switched off or deleted since the page was opened.
  if (isGone) notFound();

  const month = singleMonth(asked);
  // Where "only one month" leads back to from all time. Kept here rather than
  // in the URL: opened directly on all time, it is the current month.
  const [lastMonth, setLastMonth] = useState(month ?? today.slice(0, 7));
  if (month && month !== lastMonth) setLastMonth(month);

  // The same roll-up as the dashboard's overview, over rows that already carry
  // both dimensions, so a reader and the admin never see them add up
  // differently.
  const byPurpose = rollUpByPurpose(report?.transactions ?? []);
  const { summaryRef, restRef, pinned } = usePinnedColumn(
    byPurpose.length > SHORT_RANKING
  );

  // The page always sends the first report along; this is for the types.
  if (!report) return null;

  const hrefFor = (next: Partial<PublicReportUrlSearch>) =>
    publicReportHref(code, { ...asked, ...next });
  const navigate = (next: Partial<PublicReportUrlSearch>) =>
    showSearch(hrefFor(next));

  /**
   * The server intersects `purpose` with the link's scope and falls back to
   * the *whole* scope when the value is outside it — so an out-of-scope or
   * stale `?purpose=` is not a filter, and the page must agree: "Tất cả",
   * not a stale value claiming a narrowing that is not happening.
   * `fundingSource` is different: the server honours any value (it can only
   * narrow), so a stale one really does filter to nothing and is passed
   * through for its button to flag.
   */
  const purpose = report.filterPurposes.find((p) => p.id === asked.purpose);
  const fundingSource = asked.fundingSource
    ? (report.filterFundingSources.find((s) => s.id === asked.fundingSource)
        ?.name ?? t("dimensions.fundingSource.unknown"))
    : undefined;

  const { transactions, total } = report;
  const hasRows = transactions.length > 0;
  /**
   * A filter is hidden when there is nothing to choose between, with one
   * exception. A `fundingSource` in the URL is honoured by the server whatever
   * it names, so a one-pot link plus a stale value would show an empty report
   * with no visible filter and no tap to clear it. `purpose` needs no such
   * rule: an out-of-scope value is already dropped above.
   */
  const askPurpose = report.filterPurposes.length > 1;
  const askFundingSource =
    report.filterFundingSources.length > 1 || Boolean(asked.fundingSource);
  // With one Purpose the ranking is too short to fill a column: the questions
  // go under it and the chart runs across both.
  const lone = byPurpose.length === 1;
  // Where the chart begins at the earliest, however far back a hand-edited URL
  // asks: a range of centuries must not become a bar for every day of them.
  const firstMonth = transactions.reduce<string | null>((first, tx) => {
    const own = tx.date.slice(0, 7);
    return first === null || own < first ? own : first;
  }, null);

  return (
    <PublicShell>
      <div
        className={cn(
          "mx-auto max-w-[39rem]",
          hasRows ? "desk:max-w-none" : "desk:max-w-[38rem]"
        )}
      >
        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-inset py-4 desk:py-5.5">
          <div className="min-w-0 flex-[1_1_11rem]">
            <h1 className="desk:text-[1.75rem]">
              {report.linkName || t("publicReport.defaultTitle")}
            </h1>
            <p className="mt-0.5 text-small text-balance text-muted-foreground">
              {t("publicReport.sharedWithYou")}
            </p>
          </div>
          <ThemeButton className="print:hidden" />
        </header>
        <NetworkNotice of={[query]} />

        <div aria-busy={isUpdating} className={cn(isUpdating && "outdated")}>
          {/*
           * In the document as a phone shows it: summary, ranking, then the
           * filters and the chart. Side by side, the ranking moves right.
           */}
          <div
            className={cn(
              "grid grid-cols-1 items-start gap-gap",
              hasRows &&
                "desk:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] desk:grid-rows-[auto_1fr] desk:gap-x-6"
            )}
          >
            <PublicSummary
              ref={summaryRef}
              headingRef={headingRef}
              style={
                pinned
                  ? ({ "--rest": `${pinned.rest}px` } as React.CSSProperties)
                  : undefined
              }
              className={cn(
                hasRows && "desk:col-start-1",
                pinned
                  ? "desk:sticky desk:top-4 desk:row-span-full desk:mb-[calc(var(--rest)+var(--gap))]"
                  : lone
                    ? "desk:row-span-2 desk:row-start-1"
                    : hasRows && "desk:row-start-1"
              )}
              shown={asked}
              dataMonth={singleMonth(search)}
              lastMonth={lastMonth}
              today={today}
              isUpdating={isUpdating}
              trouble={trouble}
              total={total}
              previousTotal={report.previousTotal}
              count={transactions.length}
              lastDay={latestDay(transactions)}
              purpose={purpose}
              fundingSource={fundingSource}
              hrefFor={(next) =>
                hrefFor({
                  fromMonth: next ?? undefined,
                  toMonth: next ?? undefined,
                })
              }
              onClear={() => {
                navigate({ purpose: undefined, fundingSource: undefined });
                // The button just pressed is about to go.
                headingRef.current?.focus();
              }}
            />

            {hasRows && (
              <section
                className={cn(
                  "@container panel desk:col-start-2 desk:row-start-1",
                  !lone && "desk:row-span-2"
                )}
              >
                <PublicRanking items={byPurpose} total={total} />
              </section>
            )}

            {/*
             * Purposes: exactly the ones this link was given. Whatever is picked
             * is intersected server-side with the link's own scope, so a
             * hand-edited URL cannot widen it (ADR-0002).
             *
             * Funding Sources: the pots that paid for those Purposes. This is a
             * view filter, not scope: it can only narrow what the reader already
             * sees, so it needs no intersection.
             */}
            <div
              ref={restRef}
              className={cn(
                "grid grid-cols-1 gap-gap empty:hidden",
                lone && "desk:contents",
                hasRows && !lone && "desk:col-start-1",
                pinned
                  ? "desk:sticky desk:top-[calc(var(--summary)+var(--gap)+1rem)] desk:row-span-full desk:row-start-1 desk:mt-[calc(var(--summary)+var(--gap))]"
                  : hasRows && !lone && "desk:row-start-2"
              )}
              style={
                pinned
                  ? ({
                      "--summary": `${pinned.summary}px`,
                    } as React.CSSProperties)
                  : undefined
              }
            >
              {(askPurpose || askFundingSource) && (
                <div
                  className={cn(
                    "flex flex-col gap-2.5 panel",
                    lone && "desk:col-start-2 desk:row-start-2"
                  )}
                >
                  {askPurpose && (
                    <PublicFilter
                      copy={PURPOSE_COPY}
                      options={report.filterPurposes}
                      marked
                      value={purpose?.id}
                      onChange={(next) => navigate({ purpose: next })}
                      focusAfterChange={headingRef}
                    />
                  )}
                  {askFundingSource && (
                    <PublicFilter
                      copy={FUNDING_SOURCE_COPY}
                      options={report.filterFundingSources}
                      value={asked.fundingSource}
                      onChange={(next) => navigate({ fundingSource: next })}
                      focusAfterChange={headingRef}
                    />
                  )}
                </div>
              )}
              {hasRows && (
                <PeriodChart
                  className={cn(lone && "desk:col-span-2 desk:row-start-3")}
                  title={t("transactions.chart.title")}
                  transactions={transactions}
                  fromMonth={search.fromMonth}
                  toMonth={search.toMonth}
                  firstMonth={firstMonth}
                  today={today}
                  isUpdating={isUpdating}
                  trouble={trouble}
                />
              )}
            </div>
          </div>

          {hasRows && (
            <section
              id={PAYMENTS_ID}
              tabIndex={-1}
              className="@container mt-gap scroll-mt-4 panel"
            >
              <h2>{t("publicReport.transactionsHeading")}</h2>
              <PublicTransactionList
                key={toSearchString(search)}
                transactions={transactions}
              />
            </section>
          )}
        </div>
      </div>
    </PublicShell>
  );
}
