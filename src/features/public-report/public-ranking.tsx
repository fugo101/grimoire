import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Amount } from "@/components/amount";
import { Meter } from "@/components/meter";
import { Button } from "@/components/ui/button";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import { FundingSplit } from "@/features/overview/funding-split";
import { useFormatters } from "@/hooks/use-formatters";
import type { PurposeTotal } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Past this many Purposes the splits start closed. */
export const SHORT_RANKING = 6;

/**
 * What the money was spent on, largest first, with the pots that paid for it.
 * Every bar is measured against the whole total, so they compare with each
 * other and with the figure at the top. The Funding split is shown on purpose
 * (ADR-0002).
 */
export function PublicRanking({
  items,
  total,
}: {
  items: PurposeTotal[];
  total: number;
}) {
  const t = useTranslations("overview.breakdown");

  return (
    <>
      <h2 className="pb-3.5">{t("title")}</h2>
      <ul>
        {items.map((item) => (
          <Row
            key={item.id}
            item={item}
            share={item.total / total}
            isLong={items.length > SHORT_RANKING}
          />
        ))}
      </ul>
    </>
  );
}

function Row({
  item,
  share,
  isLong,
}: {
  item: PurposeTotal;
  share: number;
  isLong: boolean;
}) {
  const t = useTranslations();
  const { formatShare } = useFormatters();
  const id = useId();
  const [open, setOpen] = useState(false);
  const pots = t("dimensions.fundingSource.plural");
  const split = "ml-[1.4rem] @max-[19rem]:ml-0";

  return (
    <li
      className={cn(
        "border-t py-3.5 last:pb-0",
        isLong &&
          "py-2.5 @min-[28rem]:grid @min-[28rem]:grid-cols-[1fr_auto] @min-[28rem]:items-center @min-[28rem]:gap-x-3"
      )}
    >
      <p className="col-span-full flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[1.1875rem] font-[650] tracking-[-0.015em]">
        <span className="min-w-0 wrap-anywhere">
          <PurposeMark id={item.id} />
          {item.name}
        </span>
        <Amount
          value={item.total}
          className="ml-auto @max-[16rem]:text-[min(1em,10.4cqi)]"
        />
      </p>
      {/* A fixed column for the figure, so every bar has the same full width. */}
      <div className="mt-1.5 grid grid-cols-[1fr_4.65rem] items-center text-small">
        <Meter ratio={share} />
        <span className="text-right whitespace-nowrap text-muted-foreground">
          {formatShare(share, { fine: isLong })}
        </span>
      </div>
      {isLong ? (
        <>
          <Button
            className="mt-1.5"
            aria-label={t("overview.breakdown.split", { name: item.name })}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
          >
            {pots}
            <ChevronDown aria-hidden className={cn(open && "rotate-180")} />
          </Button>
          <FundingSplit
            id={id}
            parts={item.byFundingSource}
            // Paper cannot be tapped, so print shows every split.
            className={cn(
              split,
              "col-span-full mt-1",
              !open && "hidden print:block"
            )}
          />
        </>
      ) : (
        <FundingSplit
          heading={pots}
          parts={item.byFundingSource}
          className={cn(split, "mt-2")}
        />
      )}
    </li>
  );
}
