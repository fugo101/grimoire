import { useEffect, useMemo, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useTranslations } from "next-intl";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useFormatters } from "@/hooks/use-formatters";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  type Granularity,
  groupTransactionsByGranularity,
} from "@/lib/chart-utils";
import { ExpenseChartCard } from "./expense-chart-card";

type ChartTransactions = Array<{ amount: number; date: string }>;

export function ExpenseChart({
  transactions,
}: {
  transactions: ChartTransactions;
}) {
  return (
    <ExpenseChartCard>
      {(granularity) => (
        <ExpenseChartPlot
          transactions={transactions}
          granularity={granularity}
        />
      )}
    </ExpenseChartCard>
  );
}

export function ExpenseChartPlot({
  transactions,
  granularity,
}: {
  transactions: ChartTransactions;
  granularity: Granularity;
}) {
  const t = useTranslations();
  const { formatCompactNumber, formatCompactVND, formatVND } = useFormatters();
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const tapToShowTooltip = useMediaQuery("(hover: none)");
  const chart = useRef<HTMLDivElement>(null);
  const [tooltipDismissed, setTooltipDismissed] = useState(false);

  useEffect(() => {
    function dismissOutsideChart(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        chart.current &&
        !chart.current.contains(event.target)
      ) {
        setTooltipDismissed(true);
      }
    }
    // A touch interaction has no mouseleave to clear Recharts' active tick.
    document.addEventListener("pointerdown", dismissOutsideChart, true);
    return () =>
      document.removeEventListener("pointerdown", dismissOutsideChart, true);
  }, []);

  const chartConfig = {
    total: { label: t("common.totalSpent"), color: "var(--chart-1)" },
  } satisfies ChartConfig;
  const chartData = useMemo(
    () =>
      groupTransactionsByGranularity(transactions, granularity, {
        week: (week) => t("common.format.week", { week }),
        month: (month, year) =>
          t("common.format.shortMonthYear", { month, year }),
      }),
    [transactions, granularity, t]
  );

  if (chartData.length === 0) {
    return (
      <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
        {t("transactions.chart.empty")}
      </div>
    );
  }

  return (
    <ChartContainer
      ref={chart}
      config={chartConfig}
      className="h-[220px] w-full sm:h-[280px]"
      onKeyDown={() => setTooltipDismissed(false)}
    >
      <BarChart
        data={chartData}
        margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
        onClick={() => setTooltipDismissed(false)}
        onMouseMove={() => setTooltipDismissed(false)}
      >
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fontSize: 12 }}
        />
        <YAxis
          tickFormatter={isDesktop ? formatCompactVND : formatCompactNumber}
          tickLine={false}
          axisLine={false}
          width={isDesktop ? 56 : "auto"}
          tick={{ fontSize: 12 }}
        />
        <ChartTooltip
          active={tooltipDismissed ? false : undefined}
          trigger={tapToShowTooltip ? "click" : "hover"}
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value) => [
                formatVND(Number(value)),
                t("common.totalSpent"),
              ]}
            />
          }
        />
        <Bar dataKey="total" fill="var(--color-total)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
