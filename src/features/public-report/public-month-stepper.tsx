import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { addMonths, getCurrentMonth } from "@/lib/format";
import { useFormatters } from "@/hooks/use-formatters";

/**
 * Month navigation for the shared report.
 *
 * Larger and plainer than the dashboard's stepper, and it says "Tháng trước" /
 * "Tháng sau" in words rather than relying on the arrows alone. The reader here
 * did not choose this app and may never have used it before; an unlabelled
 * chevron is a guess, not an affordance.
 *
 * This replaces a popover holding a two-year grid and an English quick-select
 * column — a control that assumed someone wanted to think about date ranges.
 */
export function PublicMonthStepper({
  month,
  pending,
  onChange,
}: {
  month: string | null;
  pending: boolean;
  onChange: (month: string | null) => void;
}) {
  const t = useTranslations();
  const { formatMonthLabel } = useFormatters();
  const current = getCurrentMonth();
  const active = month ?? current;
  const atCurrent = active >= current;

  /*
   * Pending blocks a second step (a double tap must not jump two months) via
   * aria-disabled and an ignored click rather than `disabled`: a disabled
   * button drops keyboard focus to <body>, so a keyboard or screen-reader user
   * would lose their place on every step. The page's own dimmed, aria-busy
   * feedback is the visual cue.
   */
  const unlessPending = (step: () => void) => () => {
    if (!pending) step();
  };

  return (
    <div className="space-y-2">
      <div className="flex min-w-0 flex-wrap items-stretch gap-2">
        <Button
          variant="outline"
          className="h-auto min-h-14 min-w-0 flex-[1_1_6rem] px-2 py-2 wrap-anywhere whitespace-normal text-muted-foreground"
          aria-disabled={pending}
          onClick={unlessPending(() => onChange(addMonths(active, -1)))}
        >
          <ChevronLeft className="size-4" />
          {t("common.previousMonth")}
        </Button>

        <div
          aria-live="polite"
          className="flex min-h-14 min-w-0 flex-[1.4_1_7rem] items-center justify-center rounded-lg border border-input bg-muted/40 px-2 py-2 text-center font-semibold wrap-anywhere"
        >
          {month ? formatMonthLabel(month) : t("common.allTime")}
        </div>

        <Button
          variant="outline"
          className="h-auto min-h-14 min-w-0 flex-[1_1_6rem] px-2 py-2 wrap-anywhere whitespace-normal text-muted-foreground"
          disabled={atCurrent && month !== null}
          aria-disabled={pending}
          onClick={unlessPending(() => onChange(addMonths(active, 1)))}
        >
          {t("common.nextMonth")}
          <ChevronRight className="size-4" />
        </Button>
      </div>

      <div className="text-center">
        <Button
          variant="link"
          className="h-auto min-h-11 max-w-full py-2 wrap-anywhere whitespace-normal"
          aria-disabled={pending}
          onClick={unlessPending(() => onChange(month ? null : current))}
        >
          {t(month ? "publicReport.showAllTime" : "publicReport.onlyThisMonth")}
        </Button>
      </div>
    </div>
  );
}
