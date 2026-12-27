import Link from "next/link";
import { ArrowDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { HeadlineAmount } from "@/components/amount";
import { MonthComparison } from "@/components/month-comparison";
import { Button, buttonVariants } from "@/components/ui/button";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import { useFormatters } from "@/hooks/use-formatters";
import { addMonths, formatDay } from "@/lib/format";
import type { PublicReportUrlSearch } from "@/lib/search-params";
import type { DimensionOption } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Where the count beside the month leads. */
export const PAYMENTS_ID = "khoan-chi";

type Period = Pick<PublicReportUrlSearch, "fromMonth" | "toMonth">;

/**
 * A single month is expressed as fromMonth === toMonth, which keeps the URL
 * contract unchanged and means the server needs no new search parameter.
 */
export function singleMonth({ fromMonth, toMonth }: Period): string | null {
  return fromMonth && fromMonth === toMonth ? fromMonth : null;
}

/**
 * What the reader came for: how much, over what time, under which filters, and
 * the way to another month. The steps are in words, "Tháng trước" and "Tháng
 * sau": the reader did not choose this app and may never have used it, so an
 * unlabelled arrow would be a guess.
 */
export function PublicSummary({
  ref,
  headingRef,
  className,
  style,
  shown,
  dataMonth,
  lastMonth,
  today,
  pending,
  total,
  previousTotal,
  count,
  lastDay,
  purpose,
  fundingSource,
  onPeriod,
  onClear,
}: {
  ref?: React.Ref<HTMLElement>;
  /**
   * Where focus is taken after a filter changes. The heading, not the panel: a
   * sheet returning focus to a box hands it to the first control inside.
   */
  headingRef?: React.Ref<HTMLHeadingElement>;
  className?: string;
  style?: React.CSSProperties;
  /** The period being asked for, which runs ahead of the figures. */
  shown: Period;
  /** The one month the figures are of, if they are of one. */
  dataMonth: string | null;
  /** The month to go back to when no single one is shown. */
  lastMonth: string;
  /** `YYYY-MM-DD`, the day in Vietnam. */
  today: string;
  pending: boolean;
  total: number;
  previousTotal: number | null;
  count: number;
  /** The day of the latest payment shown, `YYYY-MM-DD`. */
  lastDay: string | null;
  purpose: DimensionOption | undefined;
  /** The chosen pot's name, or that it no longer exists. */
  fundingSource: string | undefined;
  onPeriod: (month: string | null) => void;
  onClear: () => void;
}) {
  const t = useTranslations("publicReport");
  const tAll = useTranslations();
  const { formatMonth, formatMonthLabel } = useFormatters();

  const month = singleMonth(shown);
  const current = today.slice(0, 7);
  const atCurrent = month !== null && month >= current;
  const { fromMonth, toMonth } = shown;
  const heading = month
    ? formatMonthLabel(month)
    : fromMonth && toMonth
      ? t("period.range", {
          from: formatMonth(fromMonth),
          to: formatMonth(toMonth),
        })
      : fromMonth
        ? t("period.since", { month: formatMonth(fromMonth) })
        : toMonth
          ? t("period.until", { month: formatMonth(toMonth) })
          : tAll("common.allTime");

  const filtered = purpose !== undefined || fundingSource !== undefined;
  // "Up to today", unless something is already entered past it.
  const running = dataMonth === current && !(lastDay && lastDay > today);
  const day = running ? formatDay(today).slice(0, 5) : null;
  const caption = day
    ? t(filtered ? "total.labelFilteredUntil" : "total.labelUntil", { day })
    : t(filtered ? "total.labelFiltered" : "total.label");

  return (
    <section
      ref={ref}
      className={cn("@container scroll-mt-4 panel", className)}
      style={style}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
        <h2
          ref={headingRef}
          tabIndex={-1}
          aria-live="polite"
          className="scroll-mt-10 text-[1.3125rem] @max-[19rem]:text-[1.0625rem]"
        >
          {heading}
        </h2>
        {count > 0 && (
          <Link
            href={`#${PAYMENTS_ID}`}
            // The router keeps Back right but does nothing the second time, nor
            // does it bring the keyboard along.
            onClick={() => {
              const payments = document.getElementById(PAYMENTS_ID);
              payments?.focus({ preventScroll: true });
              payments?.scrollIntoView();
            }}
            className={cn(buttonVariants(), "ml-auto px-[0.45rem]")}
          >
            {t("total.count", { count })}
            <ArrowDown aria-hidden />
          </Link>
        )}
      </div>

      {/* Stays mounted and only changes its words, so that it is read out. */}
      <div aria-live="polite" className="mt-3">
        {filtered && (
          <div className="mb-3">
            {purpose && (
              <p>
                {t.rich("filter.applied", {
                  label: tAll("dimensions.purpose.plural"),
                  value: purpose.name,
                  mark: () => <PurposeMark id={purpose.id} />,
                })}
              </p>
            )}
            {fundingSource !== undefined && (
              <p>
                {t.rich("filter.applied", {
                  label: tAll("dimensions.fundingSource.plural"),
                  value: fundingSource,
                  mark: () => null,
                })}
              </p>
            )}
            <Button className="mt-2" onClick={onClear}>
              {t("filter.clear")}
            </Button>
          </div>
        )}
        <p className="font-medium text-muted-foreground">{caption}</p>
        <HeadlineAmount
          value={total}
          scale="report"
          className="mt-0.5 mb-4 text-right"
        />
        {count === 0 && (
          <p className="mb-4">{t(filtered ? "noMatch" : "empty")}</p>
        )}
        {dataMonth && previousTotal !== null && (
          <MonthComparison
            month={dataMonth}
            total={total}
            previousTotal={previousTotal}
          />
        )}
      </div>

      {/*
       * Pending blocks a second step, so a double tap cannot jump two months.
       * The buttons stay focusable meanwhile (one that is merely `disabled`
       * drops the keyboard's place on every step) and, being `busy`, keep
       * their look instead of flashing as unavailable.
       */}
      <div className="mt-4 flex flex-wrap gap-2 print:hidden">
        {month && (
          <>
            <Button
              className="flex-auto"
              disabled={pending}
              aria-busy={pending}
              focusableWhenDisabled
              onClick={() => onPeriod(addMonths(month, -1))}
            >
              <ChevronLeft aria-hidden />
              {tAll("common.previousMonth")}
            </Button>
            <Button
              className="flex-auto"
              disabled={pending || atCurrent}
              aria-busy={pending && !atCurrent}
              focusableWhenDisabled
              onClick={() => onPeriod(addMonths(month, 1))}
            >
              {tAll("common.nextMonth")}
              {!atCurrent && <ChevronRight aria-hidden />}
            </Button>
          </>
        )}
        <Button
          className="w-full"
          disabled={pending}
          aria-busy={pending}
          focusableWhenDisabled
          onClick={() => onPeriod(month ? null : lastMonth)}
        >
          {month
            ? t("showAllTime")
            : t("onlyThisMonth", { month: formatMonth(lastMonth) })}
        </Button>
      </div>
    </section>
  );
}
