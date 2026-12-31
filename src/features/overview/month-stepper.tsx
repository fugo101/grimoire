import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { StepLink } from "@/components/step-link";
import { addMonths, getCurrentMonth } from "@/lib/format";
import { useFormatters } from "@/hooks/use-formatters";
import { overviewHref } from "@/lib/search-params";

/**
 * Month navigation as two arrows around the page's heading. Stepping one month
 * at a time is what people actually do, and it is reachable with a thumb and
 * no reading.
 *
 * Stepping past the current month is blocked: there is nothing there, and an
 * empty screen reads as a bug rather than as "the future has no spending yet".
 * The arrow keeps the focus when that happens (see `StepLink`).
 *
 * Where the three do not fit in a line, the month goes above the arrows.
 */
export function MonthStepper({ month }: { month: string }) {
  const t = useTranslations("common");
  const tNav = useTranslations("dashboard.nav");
  const { formatMonthLabel } = useFormatters();
  const isLast = month >= getCurrentMonth();

  return (
    <div className="flex items-center justify-between gap-2 @max-[17rem]:flex-wrap">
      <StepLink
        size="icon"
        className="@max-[17rem]:flex-auto print:hidden"
        aria-label={t("previousMonth")}
        title={t("previousMonth")}
        href={overviewHref(addMonths(month, -1))}
      >
        <ChevronLeft aria-hidden />
      </StepLink>
      <h1
        aria-live="polite"
        className="text-center text-[1.3125rem] desk:text-2xl @max-[20rem]:text-[1.125rem] @max-[17rem]:-order-1 @max-[17rem]:w-full"
      >
        <span className="sr-only">{tNav("overview")} </span>
        {formatMonthLabel(month)}
      </h1>
      <StepLink
        size="icon"
        className="@max-[17rem]:flex-auto print:hidden"
        aria-label={t("nextMonth")}
        title={t("nextMonth")}
        disabled={isLast}
        href={overviewHref(isLast ? month : addMonths(month, 1))}
      >
        <ChevronRight aria-hidden />
      </StepLink>
    </div>
  );
}
