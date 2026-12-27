import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { cn } from "@/lib/utils";

/**
 * Six months as bars from one common zero, each with its exact figure, so
 * nothing needs an axis or a hover. The last one is the month being looked at.
 *
 * Plain elements rather than a charting library: six labelled lengths are a
 * list, and this way the list is what a screen reader gets.
 */
export function SixMonths({
  series,
}: {
  series: { month: string; total: number }[];
}) {
  const t = useTranslations("overview.trend");
  const peak = Math.max(...series.map((point) => point.total), 1);
  return (
    <section className="@container mt-6.5 border-t-3 border-double pt-2.5">
      <h2 className="flex min-h-11 items-center text-[1.1875rem] book:mb-1 book:text-xl">
        {t("title")}
      </h2>
      <ul className="grid grid-cols-[max-content_1fr_max-content] items-center gap-x-4 text-sm text-muted-foreground @max-[26rem]:gap-x-2.5 @max-[17rem]:grid-cols-[auto_1fr] @max-[17rem]:text-xs">
        {series.map(({ month, total }, i) => {
          const current = i === series.length - 1;
          const [year, mon] = month.split("-");
          return (
            <li
              key={month}
              className={cn("contents", current && "font-bold text-brand")}
            >
              <span>{`${mon}/${year}`}</span>
              <span
                aria-hidden
                className="flex h-8 items-center border-l border-muted-foreground @max-[17rem]:order-1 @max-[17rem]:col-span-2 @max-[17rem]:h-5"
              >
                <span
                  className={cn(
                    "rounded-r-[0.1rem]",
                    current
                      ? "h-3 bg-brand forced-colors:bg-[Highlight]"
                      : "h-2 bg-bar forced-colors:bg-[CanvasText]"
                  )}
                  style={{ width: `${(100 * total) / peak}%` }}
                />
              </span>
              <Amount
                value={total}
                className={cn(
                  "justify-self-end text-[0.9375rem] @max-[26rem]:text-sm @max-[17rem]:text-xs",
                  current ? "font-bold" : "text-foreground"
                )}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
