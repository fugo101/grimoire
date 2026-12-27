import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { addMonths, getCurrentMonth } from "@/lib/format";
import { useFormatters } from "@/hooks/use-formatters";

/**
 * Month navigation as two arrows around the page's heading. Stepping one month
 * at a time is what people actually do, and it is reachable with a thumb and
 * no reading.
 *
 * Stepping past the current month is blocked: there is nothing there, and an
 * empty screen reads as a bug rather than as "the future has no spending yet".
 * The button stays focusable when that happens, so stepping back to today from
 * the keyboard does not drop focus.
 */
export function MonthStepper({
  month,
  onChange,
}: {
  month: string;
  onChange: (month: string) => void;
}) {
  const t = useTranslations("common");
  const tNav = useTranslations("dashboard.nav");
  const { formatMonthLabel } = useFormatters();
  const step =
    "border-border data-disabled:cursor-default data-disabled:border-dashed data-disabled:text-muted-foreground data-disabled:hover:bg-transparent";

  return (
    <div className="mx-auto flex max-w-84 items-center justify-between gap-2">
      <Button
        variant="outline"
        size="icon"
        className={step}
        aria-label={t("previousMonth")}
        title={t("previousMonth")}
        onClick={() => onChange(addMonths(month, -1))}
      >
        <ChevronLeft className="size-5" />
      </Button>
      <h1
        aria-live="polite"
        className="text-center text-lg book:text-[1.375rem]"
      >
        <span className="sr-only">{tNav("overview")} </span>
        {formatMonthLabel(month)}
      </h1>
      <Button
        variant="outline"
        size="icon"
        className={step}
        aria-label={t("nextMonth")}
        title={t("nextMonth")}
        disabled={month >= getCurrentMonth()}
        focusableWhenDisabled
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight className="size-5" />
      </Button>
    </div>
  );
}
