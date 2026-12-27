"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { MonthComparison } from "@/components/month-comparison";
import { monthSoFar } from "@/features/overview/month-days";
import { MonthRing } from "@/features/overview/month-ring";
import { MonthStepper } from "@/features/overview/month-stepper";
import { PurposeRanking } from "@/features/overview/purpose-ranking";
import { SixMonths } from "@/features/overview/six-months";
import { useDelayedPending } from "@/hooks/use-delayed-pending";
import { useToday } from "@/hooks/use-today";
import { overviewQueryOptions } from "@/lib/query-options";
import { cn } from "@/lib/utils";

/** Past this many Purposes the ranking starts compact and outgrows the page. */
const SHORT_RANKING = 6;

export function OverviewView({ month }: { month: string }) {
  const t = useTranslations("overview");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const showPending = useDelayedPending(isPending);
  const { data } = useSuspenseQuery(overviewQueryOptions(month));
  const { days, until } = monthSoFar(month, useToday(), data.lastDay);

  // Whether the month has been stepped since the page opened, for the ring to
  // settle then and not on arrival. State set while rendering, React's way of
  // keeping what the previous props were.
  const [shown, setShown] = useState({ month, stepped: false });
  if (shown.month !== month) setShown({ month, stepped: true });

  const perDay = Math.round(data.total / days);
  const ranks = data.byPurpose.length;
  const isLong = ranks > SHORT_RANKING;
  // Enough lines beside it that the ring's group can fill their height.
  const fills = ranks >= 4 && !isLong;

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
        "grid items-start gap-gap transition-opacity desk:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] desk:gap-6",
        showPending && "opacity-60"
      )}
    >
      {/* The negative `top` lets a column taller than the window scroll to
          its end before it stays. */}
      <div
        className={cn(
          "flex flex-col gap-gap desk:gap-6",
          fills && "desk:max-h-[49rem] desk:self-stretch",
          isLong && "desk:sticky desk:top-[min(1rem,100dvh-59rem)]"
        )}
      >
        <section
          className={cn("@container flex flex-col panel", fills && "grow")}
        >
          <MonthStepper month={month} onChange={navigateToMonth} />
          <div className="my-auto py-3 desk:py-4">
            <MonthRing
              month={month}
              until={until}
              total={data.total}
              count={data.count}
              items={data.byPurpose}
              settle={shown.stepped}
              className={cn(
                "max-w-87",
                isLong ? "desk:max-w-104" : "desk:max-w-112"
              )}
            />
          </div>
          {data.total === 0 && (
            <p className="mb-3 text-center text-small">{t("empty")}</p>
          )}
          <MonthComparison
            month={month}
            total={data.total}
            previousTotal={data.previousTotal}
            className="text-[0.9375rem] desk:text-base"
          />
          <p className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-[0.9375rem] desk:text-base">
            {t("perDay")}
            <Amount value={perDay} className="ml-auto font-semibold" />
          </p>
        </section>
        {/* A long ranking leaves room under the ring on a wide screen. The
            copy after the ranking is the one a phone shows, in its order. */}
        {isLong && (
          <SixMonths series={data.monthlySeries} className="max-desk:hidden" />
        )}
      </div>

      <div className="flex flex-col gap-gap desk:gap-6">
        {ranks > 0 && (
          <PurposeRanking
            key={month}
            month={month}
            items={data.byPurpose}
            total={data.total}
            openFirst={!isLong}
          />
        )}
        <SixMonths
          series={data.monthlySeries}
          className={cn(isLong && "desk:hidden")}
        />
      </div>
    </div>
  );
}
