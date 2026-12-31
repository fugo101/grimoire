import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Amount } from "@/components/amount";
import { Meter } from "@/components/meter";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  calendarPeriods,
  chartSpan,
  type Granularity,
  type Period,
} from "@/lib/chart-utils";
import { FigureLabel } from "@/components/updating";
import type { Trouble } from "@/hooks/use-screen-query";
import { formatDay, formatMonth } from "@/lib/format";
import { cn } from "@/lib/utils";

const GRANULARITIES: Granularity[] = ["day", "week", "month", "year"];

/** Up to this many periods each get a line with their name and amount. */
const LINES = 7;
/** Past this many the bars are one path instead of an element each. */
const SEPARATE = 72;

/**
 * Spending over time, one bar per calendar period with the empty ones left
 * empty. A few periods are written out in full, a line each. More than that
 * become columns with the peak and both ends named, and every exact figure one
 * tap away in a sheet, which opens at the column touched. Short charts have no
 * such sheet: it would only repeat them.
 *
 * Heights and lengths start at zero and have no minimum, so a period that
 * cannot be seen really was that small.
 *
 * Before the figures are known it stands as it will, with the periods the range
 * is sure to have.
 */
export function PeriodChart({
  title,
  transactions,
  fromMonth,
  toMonth,
  firstMonth,
  today,
  isUpdating = false,
  trouble,
  className,
}: {
  title: string;
  /** Undefined until they are known. */
  transactions: { amount: number; date: string }[] | undefined;
  fromMonth: string | undefined;
  toMonth: string | undefined;
  firstMonth: string | null;
  /**
   * The server's day, handed down: a reader in another time zone would
   * otherwise hydrate a chart with a different number of periods.
   */
  today: string;
  /** While these are not yet the figures asked for: the sheet says so itself. */
  isUpdating?: boolean;
  trouble?: Trouble;
  className?: string;
}) {
  const t = useTranslations("transactions.chart");
  const [unit, setUnit] = useState<Granularity>("week");
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const pickedLine = useRef<HTMLLIElement>(null);

  const isLoading = transactions === undefined;
  const rows = transactions ?? [];
  const periods = calendarPeriods(
    rows,
    unit,
    chartSpan(rows, { fromMonth, toMonth, firstMonth, today })
  );
  const count = periods.length;
  const last = periods[count - 1];
  const peakIndex = periods.reduce(
    (best, period, i) => (period.total > periods[best].total ? i : best),
    0
  );
  const peak = periods[peakIndex];
  // With no first month to start from there is no telling yet: most likely many.
  const isUnbounded = isLoading && firstMonth === null && !fromMonth;
  const ratio = (period: Period) =>
    peak.total > 0 ? period.total / peak.total : 0;

  // The year is only worth its width when the range covers more than one.
  const manyYears = periods[0].start.slice(0, 4) !== last.end.slice(0, 4);
  function name(period: Period, full = manyYears) {
    if (unit === "month") return formatMonth(period.key);
    if (unit === "year") return period.key;
    const day = (iso: string) =>
      full ? formatDay(iso) : formatDay(iso).slice(0, 5);
    return period.start === period.end
      ? day(period.start)
      : t("range", { start: day(period.start), end: day(period.end) });
  }

  function openAt(index: number | null) {
    setPicked(index);
    setOpen(true);
  }

  return (
    <figure
      className={cn("@container panel", className)}
      aria-labelledby="period-chart-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="period-chart-title" className="text-base desk:text-lg">
          {title}
        </h2>
        <NativeSelect
          aria-label={t("unit")}
          value={unit}
          onChange={(event) => setUnit(event.target.value as Granularity)}
        >
          {GRANULARITIES.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`granularity.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {count <= LINES && !isUnbounded ? (
        <ul className="mt-2.5 grid grid-cols-[auto_minmax(3rem,1fr)_auto] gap-x-2.5 gap-y-2 text-small @max-[17rem]:gap-y-3.5">
          {periods.map((period, i) => (
            <li
              key={period.key}
              className={cn(
                "col-span-3 grid grid-cols-subgrid items-center gap-y-1 @max-[17rem]:flex @max-[17rem]:flex-wrap",
                i === peakIndex && peak.total > 0 && "font-[650]"
              )}
            >
              <span>{name(period)}</span>
              <Meter
                ratio={ratio(period)}
                className="@max-[17rem]:order-1 @max-[17rem]:w-full"
              />
              <Amount
                value={isLoading ? undefined : period.total}
                className="ml-auto"
              />
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-3 text-small">
            {isLoading ? (
              <span>
                <Skeleton className="w-[11em]" />
              </span>
            ) : (
              t("peak", { period: name(peak) })
            )}
            <Amount
              value={isLoading ? undefined : peak.total}
              className="ml-auto font-[650]"
            />
          </p>
          <div
            aria-hidden="true"
            className="relative mt-3 flex h-24 cursor-pointer items-end border-b border-input"
            onClick={(event) => {
              if (isLoading) return;
              const box = event.currentTarget.getBoundingClientRect();
              const at = Math.floor(
                ((event.clientX - box.left) / box.width) * count
              );
              openAt(Math.min(Math.max(at, 0), count - 1));
            }}
          >
            {count <= SEPARATE ? (
              periods.map((period) => (
                <span
                  key={period.key}
                  className="flex h-full flex-1 items-end justify-center"
                >
                  <span
                    data-bar=""
                    className="w-[80%] max-w-6 bg-bar forced-color-adjust-none forced-colors:bg-[CanvasText]"
                    style={{ height: `${100 * ratio(period)}%` }}
                  />
                </span>
              ))
            ) : (
              <svg
                viewBox={`0 0 ${count * 10} 100`}
                preserveAspectRatio="none"
                className="absolute inset-0 size-full"
              >
                <path
                  className="fill-bar"
                  d={periods
                    .map((period, i) =>
                      period.total > 0
                        ? `M${i * 10 + 1} 100V${100 - 100 * ratio(period)}h8V100Z`
                        : ""
                    )
                    .join("")}
                />
              </svg>
            )}
          </div>
          <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-small">
            <span>{isUnbounded ? <Skeleton /> : name(periods[0])}</span>
            <span>{isUnbounded ? <Skeleton /> : name(last)}</span>
          </p>
          <Button
            aria-haspopup="dialog"
            className="mt-3 w-full print:hidden"
            disabled={isLoading}
            onClick={() => openAt(null)}
          >
            {t(`detail.${unit}`)}
            <ChevronRight aria-hidden />
          </Button>

          <ResponsiveModal
            open={open}
            onOpenChange={setOpen}
            title={
              <FigureLabel isUpdating={isUpdating} trouble={trouble}>
                {t("title")}
              </FigureLabel>
            }
            initialFocus={() => {
              pickedLine.current?.scrollIntoView({ block: "center" });
              return pickedLine.current ?? true;
            }}
          >
            {/* Focusable, or Safari's keyboard has no way to scroll it. */}
            <ul
              tabIndex={0}
              aria-label={title}
              aria-busy={isUpdating}
              className={cn(
                "rounded-lg -outline-offset-2",
                isUpdating && "outdated"
              )}
            >
              {periods.map((period, i) => (
                <li
                  key={period.key}
                  ref={i === picked ? pickedLine : undefined}
                  tabIndex={i === picked ? -1 : undefined}
                  className={cn(
                    "flex min-h-hit flex-wrap items-center justify-between gap-x-3 border-b py-2",
                    i === picked &&
                      "-mx-2 rounded-lg border-transparent bg-chosen px-2 font-[675] outline-none forced-colors:border-2 forced-colors:border-[Highlight]"
                  )}
                >
                  {name(period, true)}
                  <Amount value={period.total} className="ml-auto" />
                </li>
              ))}
            </ul>
          </ResponsiveModal>
        </>
      )}
    </figure>
  );
}
