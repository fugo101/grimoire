import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import { useFormatters } from "@/hooks/use-formatters";
import type { PurposeTotal } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * What the money was spent on, ranked.
 *
 * This is the chart the whole change exists for. It used to roll up to the
 * root category — which pot the money came out of — and so answered a question
 * nobody was asking on the headline screen. It groups by Purpose now.
 *
 * Ranked magnitude, so: horizontal bars, sorted, one colour. Every bar is the
 * same hue on purpose. Colour here would encode rank, and rank is already
 * encoded by order and by length — worse, a per-rank palette means the same
 * Purpose changes colour as spending shifts month to month, which is exactly
 * the "colour follows rank, not entity" mistake. Length carries the magnitude;
 * the name and the amount are text beside it.
 *
 * Under each bar sits the same figure split by Funding Source. The shares
 * partition exactly the rows the bar sums, so they always add back up to it —
 * which is what lets the reader treat the smaller numbers as parts of the
 * bigger one rather than as a second, possibly disagreeing, measurement.
 */
export function PurposeBreakdown({
  items,
  total,
  wrapNames = false,
}: {
  items: PurposeTotal[];
  total: number;
  wrapNames?: boolean;
}) {
  const t = useTranslations("overview.breakdown");
  const { formatVND } = useFormatters();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <Empty>
            <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("emptyDescription")}</EmptyDescription>
          </Empty>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const pct = total > 0 ? (item.total / total) * 100 : 0;
              return (
                <li key={item.id} className="space-y-1.5">
                  <div
                    className={cn(
                      "flex items-baseline justify-between gap-3",
                      wrapNames && "flex-wrap gap-y-1"
                    )}
                  >
                    <span
                      className={cn(
                        "min-w-0 font-medium",
                        wrapNames ? "flex-[1_1_8rem] wrap-anywhere" : "truncate"
                      )}
                    >
                      {item.name}
                    </span>
                    <span
                      className={cn(
                        "ml-auto tabular-nums",
                        wrapNames
                          ? "max-w-full min-w-0 wrap-anywhere"
                          : "shrink-0"
                      )}
                    >
                      {formatVND(item.total)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
                      role="img"
                      aria-label={t("share", {
                        name: item.name,
                        percent: Math.round(pct),
                      })}
                    >
                      <div
                        className="h-full rounded-full bg-[var(--chart-1)]"
                        style={{ width: `${Math.max(pct, 1.5)}%` }}
                      />
                    </div>
                    <span className="w-10 shrink-0 text-right text-sm text-muted-foreground tabular-nums">
                      {Math.round(pct)}%
                    </span>
                  </div>
                  {/*
                   * Only worth showing when there is a split to show: one
                   * Funding Source would just restate the figure above it.
                   */}
                  {item.byFundingSource.length > 1 && (
                    <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                      {item.byFundingSource.map((share) => (
                        <li
                          key={share.id}
                          className={
                            wrapNames ? "min-w-0 wrap-anywhere" : undefined
                          }
                        >
                          {share.name}{" "}
                          <span className="tabular-nums">
                            {formatVND(share.total)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
