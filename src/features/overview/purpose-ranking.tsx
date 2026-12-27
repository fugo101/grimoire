import { useId, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import { formatShare } from "@/lib/format";
import { markTone } from "@/lib/purpose-marks";
import { transactionsHref } from "@/lib/search-params";
import type { PurposeTotal } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * What the money was spent on, largest first: the exact figures behind the
 * seal. Each line goes to its transactions, and its Funding split opens under
 * it. The split partitions exactly the rows the line sums, so its parts always
 * add back up to the figure above them.
 *
 * `openFirst` shows the first line's split from the start, which is how a
 * reader learns the arrow is there; a long ranking starts compact instead.
 */
export function PurposeRanking({
  month,
  items,
  total,
  markOf,
  openFirst,
}: {
  month: string;
  items: PurposeTotal[];
  total: number;
  markOf: (id: string) => number;
  openFirst: boolean;
}) {
  const t = useTranslations("overview.breakdown");
  return (
    <section className="@container mt-6.5 book:mt-0">
      <h2 className="flex min-h-11 items-center text-[1.1875rem] book:mb-1 book:text-xl">
        {t("title")}
      </h2>
      {items.length === 0 ? (
        <p className="border-t px-4 py-8 text-center text-balance">
          {t("emptyDescription")}
        </p>
      ) : (
        <ul>
          {items.map((item, i) => (
            <RankingLine
              key={item.id}
              month={month}
              item={item}
              share={item.total / total}
              mark={markOf(item.id)}
              startOpen={openFirst && i === 0}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function RankingLine({
  month,
  item,
  share,
  mark,
  startOpen,
}: {
  month: string;
  item: PurposeTotal;
  share: number;
  mark: number;
  startOpen: boolean;
}) {
  const t = useTranslations("overview.breakdown");
  const splitId = useId();
  const [open, setOpen] = useState(startOpen);
  // One source would only restate the figure above it.
  const hasSplit = item.byFundingSource.length > 1;
  // A long name or amount takes the line to itself, the rest goes under it.
  const stacked = item.name.length > 15 || item.total >= 1e8;

  return (
    <li className="border-t">
      <div className={cn("flex items-center gap-1", !hasSplit && "pr-12")}>
        <Link
          href={transactionsHref({
            fromMonth: month,
            toMonth: month,
            purpose: item.id,
          })}
          prefetch={false}
          className={cn(
            "group/line grid min-h-13.5 min-w-0 flex-1 items-center gap-x-2.5 py-2 hover:bg-accent active:shadow-[inset_0_0_0_0.1rem_var(--brand)] @max-[26rem]:gap-x-2",
            stacked
              ? "grid-cols-[auto_1fr_auto]"
              : "grid-cols-[auto_auto_1fr_auto] @max-[21rem]:grid-cols-[auto_1fr_auto]",
            "@max-[17rem]:grid-cols-[auto_1fr]"
          )}
        >
          <PurposeFlower mark={mark} className="size-7 @max-[26rem]:size-6" />
          <span
            className={cn(
              "font-figure text-lg font-[540] tracking-figure wrap-anywhere underline-offset-4 group-hover/line:text-brand group-hover/line:underline @max-[26rem]:text-[1.025rem]",
              stacked ? "col-span-2" : "@max-[21rem]:col-span-2",
              "@max-[17rem]:col-span-1"
            )}
          >
            {item.name}
          </span>
          <span
            className={cn(
              "text-sm font-bold @max-[26rem]:text-[0.8125rem]",
              stacked ? "col-start-2" : "@max-[21rem]:col-start-2"
            )}
            style={{ color: markTone(mark) }}
          >
            {formatShare(share)}
          </span>
          <Amount
            value={item.total}
            className="justify-self-end text-lg @max-[26rem]:text-base @max-[17rem]:col-span-2 @max-[17rem]:justify-self-start @max-[17rem]:text-sm"
          />
        </Link>
        {hasSplit && (
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground aria-expanded:bg-transparent aria-expanded:hover:bg-accent"
            aria-label={t("split", { name: item.name })}
            title={t("split", { name: item.name })}
            aria-expanded={open}
            aria-controls={splitId}
            onClick={() => setOpen(!open)}
          >
            <ChevronDown className={cn("size-4.5", open && "rotate-180")} />
          </Button>
        )}
      </div>
      {hasSplit && (
        <ul
          id={splitId}
          hidden={!open}
          className="mr-12 mb-3.5 ml-9.5 text-sm text-muted-foreground @max-[26rem]:ml-8 @max-[26rem]:text-[0.8125rem] @max-[21rem]:mr-0 @max-[17rem]:ml-0"
        >
          {item.byFundingSource.map((part) => (
            <li
              key={part.id}
              className="flex items-baseline gap-2 leading-[1.8] @max-[21rem]:flex-wrap @max-[21rem]:gap-y-0"
            >
              <span className="min-w-0 wrap-anywhere">{part.name}</span>
              <span
                aria-hidden
                className="min-w-3.5 flex-1 border-b border-dotted border-muted-foreground"
              />
              <Amount
                value={part.total}
                className="font-sans font-[550] tracking-normal"
              />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
