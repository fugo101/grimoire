import { useId } from "react";
import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { Meter } from "@/components/meter";
import { useFormatters } from "@/hooks/use-formatters";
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
  className,
}: {
  /** The months are known before their totals are. */
  series: { month: string; total: number | undefined }[];
  className?: string;
}) {
  const t = useTranslations("overview.trend");
  const { formatMonth } = useFormatters();
  const headingId = useId();
  const peak = Math.max(...series.map((point) => point.total ?? 0), 1);

  return (
    <section
      aria-labelledby={headingId}
      className={cn("@container panel", className)}
    >
      <h2 id={headingId}>{t("title")}</h2>
      <ul className="mt-3 grid grid-cols-[auto_minmax(3rem,1fr)_auto] gap-x-2.5 gap-y-2.5 text-small desk:gap-y-2 desk:text-base @max-[17rem]:gap-y-3.5">
        {series.map(({ month, total }, i) => (
          <li
            key={month}
            className={cn(
              "col-span-3 grid grid-cols-subgrid items-center gap-y-1 @max-[17rem]:flex @max-[17rem]:flex-wrap",
              i === series.length - 1 && "font-[650]"
            )}
          >
            <span>{formatMonth(month)}</span>
            <Meter
              ratio={(total ?? 0) / peak}
              className="@max-[17rem]:order-1 @max-[17rem]:w-full"
            />
            <Amount
              value={total}
              className="justify-self-end @max-[17rem]:ml-auto @max-[17rem]:text-[min(1em,10.4cqi)]"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
