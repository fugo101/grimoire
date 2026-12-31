import { useId, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import { FundingSplit } from "@/features/overview/funding-split";
import { useFormatters } from "@/hooks/use-formatters";
import { prefetchFigures } from "@/lib/prefetch-figures";
import { transactionsQueryOptions } from "@/lib/query-options";
import { transactionsHref } from "@/lib/search-params";
import type { PurposeTotal } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Where the ring sends focus. */
export function rankLineId(purposeId: string): string {
  return `rank-${purposeId}`;
}

// The grid of the ranking, which holds its place before it is known as well.
const LIST =
  "grid grid-cols-[auto_minmax(0,1fr)_auto_auto] gap-x-2 @max-[15rem]:block";
const LINE =
  "col-span-4 grid grid-cols-subgrid items-center border-t py-1.5 @max-[15rem]:flex @max-[15rem]:flex-col @max-[15rem]:items-stretch";
const FIGURES =
  "col-span-3 col-start-2 row-start-1 grid min-h-hit grid-cols-subgrid items-baseline gap-y-0.5 py-2.5 font-[650] desk:text-[1.0625rem] @max-[15rem]:flex @max-[15rem]:flex-wrap @max-[15rem]:gap-x-2";
const NAME =
  "col-start-1 flex min-w-0 items-baseline @max-[20rem]:col-span-3 @max-[15rem]:basis-full";
const AMOUNT =
  "col-start-3 justify-self-end @max-[15rem]:ml-auto @max-[15rem]:text-[min(1em,10.4cqi)]";

/**
 * What the money was spent on, largest first: the exact figures behind the
 * ring. Each line goes to its transactions, and its Funding split opens under
 * it. The split partitions exactly the rows the line sums, so its parts always
 * add back up to the figure above them.
 *
 * The list is one grid and every line borrows its columns, so shares and
 * amounts stay one under the other whatever the names do. A name that needs
 * the room takes a line to itself and the two figures go under it.
 *
 * `openFirst` shows the first line's split from the start, which is how a
 * reader learns the arrow is there; a long ranking starts compact instead.
 */
export function PurposeRanking({
  month,
  items,
  total,
  openFirst,
}: {
  month: string;
  items: PurposeTotal[];
  total: number;
  openFirst: boolean;
}) {
  const t = useTranslations("overview.breakdown");
  const headingId = useId();
  // Nine digits leave a phone's name column too little to be read in.
  const wideAmounts = items.some((item) => item.total >= 1e8);

  return (
    <section aria-labelledby={headingId} className="@container panel">
      <h2 id={headingId} className="pb-3">
        {t("title")}
      </h2>
      <ol className={LIST}>
        {items.map((item, i) => (
          <RankingLine
            key={item.id}
            month={month}
            item={item}
            share={item.total / total}
            fine={items.length > 6}
            wideAmounts={wideAmounts}
            startOpen={openFirst && i === 0}
          />
        ))}
      </ol>
    </section>
  );
}

/** The ranking before it is known, `lines` long at a guess, on the same grid. */
export function PurposeRankingSkeleton({ lines }: { lines: number }) {
  const t = useTranslations("overview.breakdown");
  if (lines === 0) return null;
  return (
    <section className="@container panel">
      <h2 className="pb-3">{t("title")}</h2>
      <div className={LIST}>
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} className={LINE}>
            <span className="size-9 @max-[15rem]:hidden" />
            <p className={FIGURES}>
              <span className={NAME}>
                <span>
                  <Skeleton className={i % 2 ? "w-[5em]" : "w-[6.5em]"} />
                </span>
              </span>
              <span className="col-start-2 justify-self-end text-small">
                <Skeleton className="w-[2.2em]" />
              </span>
              <Amount value={undefined} className={AMOUNT} />
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function RankingLine({
  month,
  item,
  share,
  fine,
  wideAmounts,
  startOpen,
}: {
  month: string;
  item: PurposeTotal;
  share: number;
  fine: boolean;
  wideAmounts: boolean;
  startOpen: boolean;
}) {
  const t = useTranslations("overview.breakdown");
  const { formatShare } = useFormatters();
  const queryClient = useQueryClient();
  const search = { fromMonth: month, toMonth: month, purpose: item.id };
  const splitId = useId();
  const [open, setOpen] = useState(startOpen);
  // One source would only restate the figure above it.
  const hasSplit = item.byFundingSource.length > 1;

  return (
    <li
      id={rankLineId(item.id)}
      tabIndex={-1}
      className={cn(
        LINE,
        "scroll-my-4 focus:rounded-lg focus:bg-secondary focus:outline-2 focus:outline-offset-4 focus:outline-ring forced-colors:focus:outline-[Highlight]"
      )}
    >
      {hasSplit && (
        <Button
          size="icon"
          className="col-start-1 row-start-1 @max-[15rem]:self-start print:hidden"
          aria-label={t("split", { name: item.name })}
          title={t("split", { name: item.name })}
          aria-expanded={open}
          aria-controls={splitId}
          onClick={() => setOpen(!open)}
        >
          <ChevronDown aria-hidden className={cn(open && "rotate-180")} />
        </Button>
      )}
      <Link
        href={transactionsHref(search)}
        prefetch={false}
        // Its figures come beside the screen and not after it.
        onNavigate={() =>
          void prefetchFigures(queryClient, transactionsQueryOptions(search))
        }
        className={cn(FIGURES, "group/line rounded-lg")}
      >
        <span
          className={cn(
            NAME,
            "text-brand underline-offset-4 group-hover/line:underline",
            item.name.length > 20 && "@max-[27rem]:col-span-3",
            wideAmounts && "@max-[24rem]:col-span-3"
          )}
        >
          {/* Beside the name, never alone above a long unbroken one. */}
          <PurposeMark id={item.id} />
          <span className="min-w-0 wrap-anywhere">{item.name}</span>
        </span>
        <span className="col-start-2 justify-self-end text-small font-medium whitespace-nowrap text-muted-foreground">
          {formatShare(share, { fine })}
        </span>
        <Amount value={item.total} className={AMOUNT} />
      </Link>
      {hasSplit && (
        <FundingSplit
          id={splitId}
          heading={t("sources")}
          parts={item.byFundingSource}
          // Closed by class, not `hidden`, so paper can show every split.
          className={cn(
            "col-span-3 col-start-2 mt-0.5 mb-1.5 ml-5 @max-[15rem]:ml-0",
            !open && "hidden print:block"
          )}
        />
      )}
    </li>
  );
}
