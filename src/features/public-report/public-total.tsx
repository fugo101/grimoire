import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { MonthComparison } from "@/components/month-comparison";
import { Ornament } from "@/components/ornament";
import { cn } from "@/lib/utils";

/** The headline figure, and the reason most people open this link. */
export function PublicTotal({
  ref,
  total,
  previousTotal,
  count,
}: {
  ref?: React.Ref<HTMLDivElement>;
  total: number;
  previousTotal: number | null;
  count: number;
}) {
  const t = useTranslations("publicReport.total");
  const tCommon = useTranslations("common");

  return (
    <div
      ref={ref}
      // Where the reader is taken after choosing a filter further down.
      tabIndex={-1}
      aria-live="polite"
      className="@container mt-1.5 mb-6 scroll-mt-4 text-center outline-none @min-[60rem]/reader:mt-4"
    >
      <Ornament className="mx-auto mb-1.5 h-5.5 w-20 text-brand" />
      <p className="text-muted-foreground">{tCommon("totalSpent")}</p>
      <Amount
        value={total}
        className={cn(
          "my-0.5 block leading-[1.32] font-semibold tracking-[-0.038em]",
          // Nine digits, then ten: the figure always stays on one line.
          total >= 1e9
            ? "text-[min(2.25rem,9.5cqi)]"
            : total >= 1e8
              ? "text-[min(2.5rem,10.75cqi)]"
              : "text-[min(3rem,12cqi)]"
        )}
      />
      <p className="text-muted-foreground">{t("count", { count })}</p>
      {previousTotal !== null && (
        <MonthComparison
          total={total}
          previousTotal={previousTotal}
          noneLastMonth={t("noneLastMonth")}
          className="mt-2 text-foreground"
        />
      )}
    </div>
  );
}
