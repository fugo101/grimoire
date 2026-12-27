"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { cn } from "@/lib/utils";

/**
 * "Nhiều hơn tháng trước 500.000 ₫ (50%)". One colour whichever way it went:
 * spending more is not an error and spending less is not a success, and the
 * words and the arrow already say the direction.
 */
export function MonthComparison({
  total,
  previousTotal,
  noneLastMonth,
  className,
}: {
  total: number;
  previousTotal: number;
  /** Said when there is nothing to compare with; each screen words its own. */
  noneLastMonth: string;
  className?: string;
}) {
  const t = useTranslations("common.comparison");
  const delta = total - previousTotal;
  const Icon = delta > 0 ? ArrowUp : ArrowDown;
  const percent = Math.abs(delta / previousTotal) * 100;

  return (
    <p
      className={cn(
        "flex items-center justify-center gap-x-1.5 text-center font-semibold text-brand",
        className
      )}
    >
      {previousTotal === 0 ? (
        noneLastMonth
      ) : delta === 0 ? (
        t("same")
      ) : (
        <>
          <Icon className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 wrap-anywhere">
            {t.rich("change", {
              direction: delta > 0 ? "more" : "less",
              // A change too small to round to 1% still happened.
              percent: percent < 1 ? "<1" : String(Math.round(percent)),
              amount: () => (
                <Amount value={Math.abs(delta)} className="font-[620]" />
              ),
            })}
          </span>
        </>
      )}
    </p>
  );
}
