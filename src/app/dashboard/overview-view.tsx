"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { NetworkNotice } from "@/components/network-notice";
import { Amount } from "@/components/amount";
import { MonthComparison } from "@/components/month-comparison";
import { LoadingStatus } from "@/components/loading-status";
import { monthSoFar } from "@/features/overview/month-days";
import { MonthRing } from "@/features/overview/month-ring";
import { MonthStepper } from "@/features/overview/month-stepper";
import {
  PurposeRanking,
  PurposeRankingSkeleton,
} from "@/features/overview/purpose-ranking";
import { SixMonths } from "@/features/overview/six-months";
import { useScreenQuery, type Trouble } from "@/hooks/use-screen-query";
import { useToday } from "@/hooks/use-today";
import { useUrlSearch } from "@/hooks/use-url-search";
import { addMonths } from "@/lib/format";
import {
  overviewQueryOptions,
  purposesQueryOptions,
} from "@/lib/query-options";
import { readOverviewSearch } from "@/lib/search-params";
import type { OverviewData } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Past this many Purposes the ranking starts compact and outgrows the page. */
const SHORT_RANKING = 6;

export function OverviewView() {
  const queryClient = useQueryClient();
  const currentMonth = useToday().slice(0, 7);
  const asked = useUrlSearch(readOverviewSearch).month ?? currentMonth;
  const query = useScreenQuery(overviewQueryOptions(asked));
  const { data, isUpdating, trouble } = query;

  // The months one step away, so that the step finds them there.
  useEffect(() => {
    if (isUpdating) return;
    void queryClient.prefetchQuery(overviewQueryOptions(addMonths(asked, -1)));
    if (asked < currentMonth)
      void queryClient.prefetchQuery(overviewQueryOptions(addMonths(asked, 1)));
  }, [queryClient, asked, currentMonth, isUpdating]);

  return (
    <>
      <LoadingStatus isLoading={!data} />
      <NetworkNotice of={[query]} />
      <Overview
        data={data}
        asked={asked}
        isUpdating={isUpdating}
        trouble={trouble}
      />
    </>
  );
}

function Overview({
  data,
  asked,
  isUpdating,
  trouble,
}: {
  /** Undefined on a first visit: everything then holds its place. */
  data: OverviewData | undefined;
  /** The month in the URL, which the figures may still be behind. */
  asked: string;
  isUpdating: boolean;
  trouble: Trouble;
}) {
  const t = useTranslations("overview");
  const { data: purposes = [] } = useScreenQuery(purposesQueryOptions());
  const month = data?.month ?? asked;
  const { days, until } = monthSoFar(month, useToday(), data?.lastDay ?? null);

  // Whether the month has been stepped since the page opened, for the ring to
  // settle then and not on arrival. State set while rendering, React's way of
  // keeping what the previous props were.
  const [shown, setShown] = useState({ month, stepped: false });
  if (shown.month !== month) setShown({ month, stepped: true });

  const perDay = data && Math.round(data.total / days);
  // Until it is known, as if every Purpose had been spent on.
  const ranks = data ? data.byPurpose.length : purposes.length;
  const isLong = ranks > SHORT_RANKING;
  const series =
    data?.monthlySeries ??
    [-5, -4, -3, -2, -1, 0].map((step) => ({
      month: addMonths(month, step),
      total: undefined,
    }));
  // Enough lines beside it that the ring's group can fill their height.
  const fills = ranks >= 4 && !isLong;

  return (
    <div
      aria-busy={isUpdating}
      className={cn(
        "grid items-start gap-gap desk:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] desk:gap-6",
        data && isUpdating && "outdated"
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
          <MonthStepper month={asked} />
          <div className="my-auto py-3 desk:py-4">
            <MonthRing
              month={month}
              until={until}
              total={data?.total}
              count={data?.count}
              items={data?.byPurpose ?? []}
              settle={shown.stepped}
              isUpdating={isUpdating}
              trouble={trouble}
              className={cn(
                "max-w-87",
                isLong ? "desk:max-w-104" : "desk:max-w-112"
              )}
            />
          </div>
          {data?.total === 0 && (
            <p className="mb-3 text-center text-small">{t("empty")}</p>
          )}
          <MonthComparison
            month={month}
            total={data?.total}
            previousTotal={data?.previousTotal}
            className="text-[0.9375rem] desk:text-base"
          />
          <p className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-[0.9375rem] desk:text-base">
            {t("perDay")}
            <Amount value={perDay} className="ml-auto font-semibold" />
          </p>
        </section>
        {/* A long ranking leaves room under the ring on a wide screen. The
            copy after the ranking is the one a phone shows, in its order. */}
        {isLong && <SixMonths series={series} className="max-desk:hidden" />}
      </div>

      <div className="flex flex-col gap-gap desk:gap-6">
        {!data && <PurposeRankingSkeleton lines={ranks} />}
        {data && ranks > 0 && (
          <PurposeRanking
            key={month}
            month={month}
            items={data.byPurpose}
            total={data.total}
            openFirst={!isLong}
          />
        )}
        <SixMonths series={series} className={cn(isLong && "desk:hidden")} />
      </div>
    </div>
  );
}
