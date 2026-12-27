import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Amount } from "@/components/amount";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import { FundingSplit } from "@/features/overview/funding-split";
import { formatShare } from "@/lib/format";
import { markTone } from "@/lib/purpose-marks";
import type { PurposeTotal } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Past this many Purposes the splits start closed. */
const SHORT_RANKING = 6;

/**
 * What the money was spent on, largest first, with the pots that paid for it.
 *
 * The dashboard's ranking without its links and its icon-only button: every
 * figure is simply there, and in a long ranking the way to it is spelled out
 * in words. The Funding split is shown on purpose (ADR-0002).
 */
export function PublicRanking({
  items,
  total,
  markOf,
}: {
  items: PurposeTotal[];
  total: number;
  markOf: (id: string) => number;
}) {
  const t = useTranslations();
  const isLong = items.length > SHORT_RANKING;

  return (
    <>
      <h2 className="pb-3 text-xl @min-[60rem]/reader:text-[1.375rem]">
        {t("overview.breakdown.title")}
      </h2>
      <ul>
        {items.map((item) => {
          const mark = markOf(item.id);
          // A long name or amount leaves the figure a line of its own.
          const stacked = item.name.length > 14 || item.total >= 1e8;
          const split = (
            <FundingSplit
              parts={item.byFundingSource}
              className="ml-10 text-[1.0625rem] @max-[27rem]:ml-8 @max-[21rem]:ml-0"
            />
          );
          return (
            <li key={item.id} className="border-t pt-3.5 pb-3.5">
              <div
                className={cn(
                  "font-figure tracking-figure grid items-center gap-x-2.5 gap-y-1.5 pb-1.5 text-[1.1875rem] @max-[27rem]:gap-x-1.5 @max-[27rem]:text-lg",
                  stacked
                    ? "grid-cols-[auto_1fr_auto]"
                    : "grid-cols-[auto_1fr_auto_auto] @max-[21rem]:grid-cols-[auto_1fr_auto]"
                )}
              >
                <PurposeFlower
                  mark={mark}
                  className="size-7.5 @max-[27rem]:size-6.5"
                />
                <span className="font-[580] wrap-anywhere">{item.name}</span>
                <span
                  className="font-sans text-[1.0625rem] font-bold tracking-normal"
                  style={{ color: markTone(mark) }}
                >
                  {formatShare(item.total / total)}
                </span>
                <Amount
                  value={item.total}
                  className={cn(
                    "text-right font-[580]",
                    stacked ? "col-span-3" : "@max-[21rem]:col-span-3"
                  )}
                />
              </div>
              {isLong ? (
                <details className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-bold text-brand [&::-webkit-details-marker]:hidden">
                    {t("dimensions.fundingSource.plural")}
                    <span className="sr-only">, {item.name}</span>
                    <ChevronDown
                      aria-hidden
                      className="size-4.5 group-open:rotate-180"
                    />
                  </summary>
                  {split}
                </details>
              ) : (
                split
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
