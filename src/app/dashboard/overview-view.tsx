"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { MonthComparison } from "@/components/month-comparison";
import { MonthSeal } from "@/features/overview/month-seal";
import { MonthStepper } from "@/features/overview/month-stepper";
import { PurposeRanking } from "@/features/overview/purpose-ranking";
import { SixMonths } from "@/features/overview/six-months";
import { useDelayedPending } from "@/hooks/use-delayed-pending";
import { markLookup } from "@/lib/purpose-marks";
import {
  overviewQueryOptions,
  purposesQueryOptions,
} from "@/lib/query-options";
import { cn } from "@/lib/utils";

/** Past this many Purposes the ranking starts compact and goes last. */
const SHORT_RANKING = 6;

export function OverviewView({ month }: { month: string }) {
  const t = useTranslations("overview");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const showPending = useDelayedPending(isPending);
  const { data } = useSuspenseQuery(overviewQueryOptions(month));
  const { data: purposes } = useSuspenseQuery(purposesQueryOptions());
  const markOf = markLookup(purposes);

  // Which way the last step went, for the seal to settle from that side. State
  // set while rendering, React's way of keeping what the previous props were.
  const [shown, setShown] = useState({ month, turnFrom: 0 });
  if (shown.month !== month) {
    setShown({ month, turnFrom: month < shown.month ? -18 : 18 });
  }

  const daysElapsed = daysToCountFor(month);
  const perDay = daysElapsed > 0 ? Math.round(data.total / daysElapsed) : 0;
  const isLong = data.byPurpose.length > SHORT_RANKING;
  const sixMonths = <SixMonths series={data.monthlySeries} />;

  // Non-shallow: App Router has no shallow-routing primitive that also
  // re-renders the server tree, so a real `router.push` is what reconstructs
  // the `loaderDeps` guarantee TanStack Router gave this page for free.
  function navigateToMonth(next: string) {
    startTransition(() => {
      router.push(`/dashboard?month=${next}`, { scroll: false });
    });
  }

  return (
    <div
      aria-busy={showPending}
      className={cn(
        "book:grid book:grid-cols-[44%_51%] items-start justify-between transition-opacity",
        showPending && "opacity-60"
      )}
    >
      {/* Stays in view beside a long ranking, where the window has the height
          to show all of it. */}
      <div className="book:[@media(min-height:46rem)]:sticky book:[@media(min-height:46rem)]:top-4">
        <MonthStepper month={month} onChange={navigateToMonth} />
        <MonthSeal
          key={month}
          month={month}
          total={data.total}
          count={data.count}
          items={data.byPurpose}
          markOf={markOf}
          turnFrom={shown.turnFrom}
        />
        <MonthComparison
          total={data.total}
          previousTotal={data.previousTotal}
          noneLastMonth={t("total.noneLastMonth")}
          className="book:text-[0.9375rem] text-sm"
        />
        <p className="book:text-[0.9375rem] mt-1.5 flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-muted-foreground">
          {t("perDay")}
          <Amount value={perDay} className="text-foreground" />
        </p>
        {isLong && sixMonths}
      </div>

      <div>
        <PurposeRanking
          key={month}
          month={month}
          items={data.byPurpose}
          total={data.total}
          markOf={markOf}
          openFirst={!isLong}
        />
        {!isLong && sixMonths}
      </div>
    </div>
  );
}

/**
 * Days to divide by for the daily average.
 *
 * For a past month that is the whole month; for the current one it is only
 * the days that have happened. Dividing this month's spending by 31 on the
 * 3rd would report an average that is wrong by an order of magnitude.
 */
function daysToCountFor(month: string, now = new Date()): number {
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = new Date(year, mon, 0).getDate();
  const isCurrent = now.getFullYear() === year && now.getMonth() + 1 === mon;
  return isCurrent ? now.getDate() : daysInMonth;
}
