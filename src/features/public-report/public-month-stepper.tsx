import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { addMonths } from "@/lib/format";
import { useFormatters } from "@/hooks/use-formatters";
import { cn } from "@/lib/utils";

/**
 * Month navigation for the shared report, in words: "Tháng trước" and "Tháng
 * sau". The reader did not choose this app and may never have used it before,
 * so an unlabelled arrow would be a guess. Over all time there is nothing to
 * step through, and only the way back to one month is left.
 */
export function PublicMonthStepper({
  month,
  current,
  pending,
  onChange,
}: {
  month: string | null;
  /** The month today is in, the last one there is. */
  current: string;
  pending: boolean;
  onChange: (month: string | null) => void;
}) {
  const t = useTranslations();
  const { formatMonthLabel } = useFormatters();
  const atCurrent = month !== null && month >= current;
  const step =
    "h-auto min-h-12 min-w-0 flex-auto gap-2 border-input px-2 py-1.5 text-[1.0625rem] wrap-anywhere whitespace-normal text-brand @max-[19.75rem]:gap-1 @max-[19.75rem]:px-1 @max-[19.75rem]:[&_svg]:hidden data-disabled:opacity-100";

  return (
    <div className="text-center">
      <h2
        aria-live="polite"
        className="text-xl @min-[60rem]/reader:text-[1.375rem]"
      >
        {month ? formatMonthLabel(month) : t("common.allTime")}
      </h2>

      {/*
       * Pending blocks a second step, so a double tap cannot jump two months.
       * The buttons stay focusable meanwhile: one that is merely `disabled`
       * drops the keyboard's place on every step.
       */}
      {month && (
        <div className="mt-3.5 flex flex-wrap gap-2">
          <Button
            variant="outline"
            className={step}
            disabled={pending}
            focusableWhenDisabled
            onClick={() => onChange(addMonths(month, -1))}
          >
            <ChevronLeft className="size-5" />
            {t("common.previousMonth")}
          </Button>
          <Button
            variant="outline"
            className={cn(
              step,
              atCurrent &&
                "cursor-default border-dashed text-muted-foreground hover:bg-transparent"
            )}
            disabled={pending || atCurrent}
            focusableWhenDisabled
            onClick={() => onChange(addMonths(month, 1))}
          >
            {t("common.nextMonth")}
            <ChevronRight className="size-5" />
          </Button>
        </div>
      )}

      <Button
        variant="link"
        className="mt-1 h-auto min-h-12 max-w-full py-1.5 text-[1.0625rem] whitespace-normal underline data-disabled:opacity-100"
        disabled={pending}
        focusableWhenDisabled
        onClick={() => onChange(month ? null : current)}
      >
        {t(month ? "publicReport.showAllTime" : "publicReport.onlyThisMonth")}
      </Button>
    </div>
  );
}
