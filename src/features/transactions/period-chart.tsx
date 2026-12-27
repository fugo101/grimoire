import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { ResponsiveModal } from "@/components/responsive-modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFormatters } from "@/hooks/use-formatters";
import {
  calendarPeriods,
  chartSpan,
  type Granularity,
  type Period,
} from "@/lib/chart-utils";
import { cn } from "@/lib/utils";

const GRANULARITIES: Granularity[] = ["day", "week", "month", "year"];

/** Up to this many bars carry their own label and value. */
const LABELLED = 4;
/** Past this many the bars are one path instead of an element each. */
const SEPARATE = 72;

const dayMonth = (day: string) => `${day.slice(8)}/${day.slice(5, 7)}`;

/**
 * Spending over time, one bar per calendar period with the empty ones left
 * empty. The whole range is always in view: past a few bars the labels give
 * way to a line saying how many there are and which is highest.
 *
 * The plot is one button. Touching it anywhere opens every exact figure at the
 * period touched, so no bar is ever too thin to ask about and nothing depends
 * on hovering. A bar under 2% of the peak is marked with a dot below the axis
 * rather than drawn taller than it is.
 */
export function PeriodChart({
  transactions,
  fromMonth,
  toMonth,
  firstMonth,
  today,
  large = false,
}: {
  transactions: { amount: number; date: string }[];
  fromMonth: string | undefined;
  toMonth: string | undefined;
  firstMonth: string | null;
  /**
   * The server's day, handed down: a reader in another time zone would
   * otherwise hydrate a chart with a different number of periods.
   */
  today: string;
  /** The Public Report's size: larger text and controls, a taller plot. */
  large?: boolean;
}) {
  const t = useTranslations("transactions.chart");
  const tWeek = useTranslations("common.format");
  const { formatCompactVND, formatVND } = useFormatters();
  const [unit, setUnit] = useState<Granularity>("week");
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const pickedLine = useRef<HTMLLIElement>(null);

  const span = chartSpan(transactions, {
    fromMonth,
    toMonth,
    firstMonth,
    today,
  });
  const periods = calendarPeriods(transactions, unit, span);
  const count = periods.length;
  const peakIndex = periods.reduce(
    (best, period, i) => (period.total > periods[best].total ? i : best),
    0
  );
  const peak = periods[peakIndex];
  const isPeak = (i: number) => i === peakIndex && peak.total > 0;
  const ratio = (period: Period) =>
    peak.total > 0 ? period.total / peak.total : 0;
  const isTiny = (period: Period) => period.total > 0 && ratio(period) < 0.02;
  const middle = (i: number) => `${(100 * (i + 0.5)) / count}%`;

  // The year is only worth its width when the range covers more than one.
  const yearOf = (period: Period) => period.key.slice(0, 4);
  const showYear = yearOf(periods[0]) !== yearOf(periods[count - 1]);
  const name = (period: Period) => {
    const year = showYear ? `/${yearOf(period).slice(2)}` : "";
    switch (unit) {
      case "day":
        return dayMonth(period.start) + year;
      case "week":
        return (
          tWeek("week", { week: String(Number(period.key.slice(6))) }) + year
        );
      case "month":
        return period.key.split("-").reverse().join("/");
      case "year":
        return period.key;
    }
  };

  const labelled = count <= LABELLED;
  // Four ten-digit amounts need more room than four ordinary ones.
  const [whenRoomy, whenTight] = large
    ? ["@max-[25rem]:hidden", "@min-[25rem]:hidden"]
    : peak.total >= 1e9
      ? ["@max-[21rem]:hidden", "@min-[21rem]:hidden"]
      : ["@max-[17rem]:hidden", "@min-[17rem]:hidden"];
  const ends = [
    ...new Set([
      0,
      ...(count > 8
        ? [0.33, 0.67].map((x) => Math.round((count - 1) * x))
        : []),
      count - 1,
    ]),
  ];

  function periodAt(event: React.MouseEvent<HTMLElement>): number | null {
    // A click from the keyboard has no position.
    if (event.type === "click" && event.detail === 0) return null;
    const box = event.currentTarget.getBoundingClientRect();
    const at = Math.floor(((event.clientX - box.left) / box.width) * count);
    return Math.min(Math.max(at, 0), count - 1);
  }

  return (
    <figure className="@container" aria-labelledby="period-chart-title">
      <div className="flex flex-wrap items-center justify-between gap-x-1.5">
        <h2
          id="period-chart-title"
          className={
            large
              ? "text-xl @min-[60rem]/reader:text-[1.375rem]"
              : "font-sans text-sm font-bold tracking-normal book:text-[0.9375rem]"
          }
        >
          {t("title")}
        </h2>
        <Select<Granularity>
          value={unit}
          onValueChange={(value) => {
            if (value !== null) setUnit(value);
          }}
        >
          <SelectTrigger
            aria-label={t("unit")}
            className={cn(
              "rounded-full border-transparent bg-transparent px-2.5 font-bold text-brand md:pl-2.5",
              large &&
                "border-input px-4 text-[1.0625rem] data-[size=default]:h-auto data-[size=default]:min-h-12 md:pl-4"
            )}
          >
            <SelectValue>
              {(value: Granularity | null) =>
                t(`granularity.${value ?? "week"}`)
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false}>
            {GRANULARITIES.map((value) => (
              <SelectItem
                key={value}
                value={value}
                className={cn("min-h-11", large && "min-h-12 text-[1.0625rem]")}
              >
                {t(`granularity.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={[
          t("title"),
          t(`count.${unit}`, { count }),
          ...(peak.total > 0
            ? [
                t("peakLabel", {
                  period: name(peak),
                  amount: formatVND(peak.total),
                }),
              ]
            : []),
        ].join(", ")}
        title={
          hovered !== null && hovered < count
            ? `${name(periods[hovered])} · ${formatVND(periods[hovered].total)}`
            : undefined
        }
        className={cn(
          "block w-full cursor-pointer touch-manipulation rounded-md text-left text-xs text-muted-foreground outline-offset-4 focus-visible:outline-3 book:text-[0.8125rem]",
          large && "mt-2 text-[1.0625rem] book:text-[1.0625rem]"
        )}
        onClick={(event) => {
          setPicked(periodAt(event));
          setOpen(true);
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse") setHovered(periodAt(event));
        }}
        onPointerLeave={() => setHovered(null)}
      >
        <span
          className={cn(
            "block text-foreground",
            !large && "text-[0.8125rem]",
            labelled && whenTight
          )}
        >
          {t(`count.${unit}`, { count })}
          {" · "}
          {peak.total > 0 ? (
            t.rich("peak", {
              period: name(peak),
              amount: () => (
                <Amount value={peak.total} className="font-bold text-brand" />
              ),
            })
          ) : (
            <Amount value={0} />
          )}
        </span>

        <span
          className={cn(
            "relative flex items-end border-b border-muted-foreground",
            large ? "h-24" : "h-13.5 book:h-21",
            !labelled
              ? "mt-2"
              : large
                ? "mt-9 @max-[25rem]:mt-2"
                : "mt-6.5 @max-[17rem]:mt-2"
          )}
        >
          {hovered !== null && hovered < count && (
            <span
              className="absolute inset-y-0 bg-accent"
              style={{
                left: `${(100 * hovered) / count}%`,
                width: `${100 / count}%`,
              }}
            />
          )}
          {count <= SEPARATE ? (
            periods.map((period, i) => (
              <span
                key={period.key}
                className="relative flex h-full flex-1 items-end justify-center"
              >
                <span
                  data-bar=""
                  className={cn(
                    "relative w-[70%]",
                    isPeak(i)
                      ? "bg-brand forced-colors:bg-[Highlight]"
                      : "bg-bar forced-colors:bg-[CanvasText]",
                    labelled
                      ? "max-w-8.5 rounded-t-[0.125rem] border-x-2 border-background before:absolute before:-inset-x-[0.28rem] before:inset-y-0 before:border-x before:border-bar @max-[31rem]:max-w-7"
                      : "max-w-6",
                    labelled && isPeak(i) && "before:border-brand"
                  )}
                  style={{ height: `${100 * ratio(period)}%` }}
                />
                {labelled && (
                  <span
                    className={cn(
                      "absolute font-semibold whitespace-nowrap text-foreground",
                      isPeak(i) && "font-extrabold text-brand",
                      whenRoomy
                    )}
                    style={{
                      bottom: `calc(${100 * ratio(period)}% + 0.18rem)`,
                    }}
                  >
                    {formatCompactVND(period.total)}
                  </span>
                )}
              </span>
            ))
          ) : (
            <svg
              viewBox={`0 0 ${count * 10} 100`}
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 size-full"
            >
              <path
                className="fill-bar"
                d={periods
                  .map((period, i) =>
                    period.total > 0 && i !== peakIndex
                      ? bar(i, ratio(period))
                      : ""
                  )
                  .join("")}
              />
              {peak.total > 0 && (
                <path className="fill-brand" d={bar(peakIndex, 1)} />
              )}
            </svg>
          )}
          {periods.map(
            (period, i) =>
              isTiny(period) && (
                <span
                  key={period.key}
                  data-tiny=""
                  className="absolute -bottom-[0.44rem] h-1 max-w-1 -translate-x-1/2 rounded-full bg-muted-foreground forced-colors:bg-[CanvasText]"
                  style={{ left: middle(i), width: `${75 / count}%` }}
                />
              )
          )}
        </span>

        {labelled && (
          <span className={cn("flex pt-2 text-center", whenRoomy)}>
            {periods.map((period) => (
              <span key={period.key} className="flex-1">
                {name(period)}
              </span>
            ))}
          </span>
        )}
        <span
          className={cn(
            "flex justify-between gap-2 pt-2",
            labelled && whenTight
          )}
        >
          {ends.map((i) => (
            <span key={i} className="@max-[17rem]:not-first:not-last:hidden">
              {name(periods[i])}
            </span>
          ))}
        </span>
        {periods.some(isTiny) && (
          <span
            className={cn("flex items-center gap-1.5", !large && "text-xs")}
          >
            <span className="size-1 shrink-0 rounded-full bg-muted-foreground forced-colors:bg-[CanvasText]" />
            {t("tooSmall")}
          </span>
        )}
      </button>

      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        title={t("title")}
        initialFocus={() => {
          pickedLine.current?.scrollIntoView({ block: "center" });
          return pickedLine.current ?? true;
        }}
      >
        <ul className={cn(large && "[--unit-min:1.0625rem]")}>
          {periods.map((period, i) => (
            <li
              key={period.key}
              ref={i === picked ? pickedLine : undefined}
              tabIndex={i === picked ? -1 : undefined}
              className={cn(
                "flex min-h-11 flex-wrap items-center gap-x-2 border-b px-2 py-2 text-[0.9375rem] outline-none",
                large && "min-h-12 text-[1.0625rem]",
                i === picked && "rounded-lg bg-accent font-bold text-brand"
              )}
            >
              <span>
                {name(period)}
                {unit === "week" &&
                  ` · ${dayMonth(period.start)} – ${dayMonth(period.end)}`}
              </span>
              <Amount value={period.total} className="ml-auto" />
            </li>
          ))}
        </ul>
      </ResponsiveModal>
    </figure>
  );
}

/** One bar in the shared path: 8 of the 10 units each period gets. */
const bar = (i: number, height: number) =>
  `M${i * 10 + 1} 100V${100 - 100 * height}h8V100Z`;
