"use client";

import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormatters } from "@/hooks/use-formatters";
import { addMonths } from "@/lib/format";
import { cn } from "@/lib/utils";

/** From here on a percentage reads worse than "gấp 12 lần". */
const TIMES = 10;

/**
 * The month against the one before it: which way and by how much, then what
 * that whole month came to. The difference and the earlier total each have
 * their own words, so neither can be taken for the other. One colour whichever
 * way it went: spending more is not an error and less is not a success.
 */
export function MonthComparison({
  month,
  total,
  previousTotal,
  className,
}: {
  month: string;
  /** Both undefined until they are known. */
  total: number | undefined;
  previousTotal: number | undefined;
  className?: string;
}) {
  const t = useTranslations("common.comparison");
  const { formatMonth } = useFormatters();
  const box = cn("border-t pt-3.5", className);
  const line = "flex flex-wrap items-baseline justify-between gap-x-3";
  const previous = (
    <p className={cn(line, "mt-1.5 text-muted-foreground")}>
      <span>{t("previous", { month: formatMonth(addMonths(month, -1)) })}</span>
      <Amount value={previousTotal} className="ml-auto" />
    </p>
  );
  if (total === undefined || previousTotal === undefined)
    return (
      <div className={box}>
        <p className={line}>
          <span className="min-w-0">
            <Skeleton className="w-[13.8em]" />
          </span>
          <Amount value={undefined} className="ml-auto" />
        </p>
        {previous}
      </div>
    );

  // Nothing now and nothing before: there is nothing to say.
  if (total === 0 && previousTotal === 0) return null;
  if (previousTotal === 0) return <p className={box}>{t("noneBefore")}</p>;

  const difference = total - previousTotal;
  const percent = (100 * Math.abs(difference)) / previousTotal;
  return (
    <div className={box}>
      <p className={line}>
        <span>
          {difference === 0
            ? t("same")
            : t("change", {
                direction: difference > 0 ? "more" : "less",
                by:
                  total / previousTotal >= TIMES
                    ? t("times", {
                        times: String(Math.round(total / previousTotal)),
                      })
                    : // A change too small to round to 1% still happened.
                      `${percent < 1 ? "<1" : Math.round(percent)}%`,
              })}
        </span>
        {difference !== 0 && (
          <Amount
            value={Math.abs(difference)}
            className="ml-auto font-semibold"
          />
        )}
      </p>
      {previous}
    </div>
  );
}
