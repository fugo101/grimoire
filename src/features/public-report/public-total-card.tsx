import { useTranslations } from "next-intl";
import { MonthComparison } from "@/components/month-comparison";
import { Card, CardContent } from "@/components/ui/card";
import { useFormatters } from "@/hooks/use-formatters";

/**
 * The headline figure, and the reason most people open this link.
 *
 * It replaces a small grey Badge that sat on the same row as the link name with
 * no mobile fallback, so a long name and the total fought over one line.
 */
export function PublicTotalCard({
  total,
  previousTotal,
  count,
}: {
  total: number;
  previousTotal: number | null;
  count: number;
}) {
  const t = useTranslations("publicReport.total");
  const tCommon = useTranslations("common");
  const { formatVND } = useFormatters();

  return (
    <Card>
      <CardContent className="@container space-y-2 py-4 text-center">
        <p className="text-muted-foreground">{tCommon("totalSpent")}</p>
        <p className="text-[clamp(1rem,10.5cqi,2.25rem)] font-bold tracking-tight wrap-anywhere tabular-nums">
          {formatVND(total)}
        </p>
        {previousTotal !== null && (
          <MonthComparison
            total={total}
            previousTotal={previousTotal}
            noneLastMonth={t("noneLastMonth")}
          />
        )}
        <p className="text-muted-foreground">{t("count", { count })}</p>
      </CardContent>
    </Card>
  );
}
