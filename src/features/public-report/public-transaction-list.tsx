import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import { formatDateTime } from "@/lib/format";
import type { TransactionTableRow } from "@/lib/types";

const PAGE_SIZE = 50;

/**
 * The shared report's list of individual entries: a line each where there is
 * room, otherwise the note and amount over the rest.
 *
 * Not the dashboard's list, and not virtualized: virtualization would cost
 * the browser's own find-on-page, a real tool for someone scanning for one
 * amount. A long history is bounded instead by rendering 50 rows at a time
 * behind "show more", so a low-end phone never lays out hundreds of rows on
 * open. Only rendering is limited; totals, the ranking and the chart are
 * computed from the full list by the caller. The caller keys this component
 * on the search params, so a month or filter change starts again at 50.
 *
 * Dates are written in full: the reader may open the link days after it was
 * sent, and "today" would then be somebody else's day.
 */
export function PublicTransactionList({
  transactions,
  markOf,
}: {
  transactions: TransactionTableRow[];
  markOf: (id: string) => number;
}) {
  const t = useTranslations();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const firstNew = useRef<HTMLLIElement>(null);

  // The button moves down or goes away, so the keyboard carries on from the
  // first row it added.
  useEffect(() => {
    if (visibleCount > PAGE_SIZE) {
      firstNew.current?.focus({ preventScroll: true });
    }
  }, [visibleCount]);

  return (
    <>
      <ul>
        {transactions.slice(0, visibleCount).map((tx, i) => {
          const isFirstNew = i === visibleCount - PAGE_SIZE && i > 0;
          return (
            <li
              key={tx.id}
              ref={isFirstNew ? firstNew : undefined}
              tabIndex={isFirstNew ? -1 : undefined}
              className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 border-t py-4 outline-none @min-[60rem]/reader:grid @min-[60rem]/reader:grid-cols-[11rem_1.4fr_1.2fr_1fr_9.5rem] @min-[60rem]/reader:gap-x-4"
            >
              <b className="min-w-0 flex-[1_1_9rem] font-figure text-lg leading-[1.55] font-[540] tracking-figure">
                {tx.note || t("common.noNote")}
              </b>
              <Amount
                value={tx.amount}
                className="ml-auto text-lg font-semibold @min-[60rem]/reader:order-last"
              />
              <span className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 @min-[60rem]/reader:contents">
                <span className="flex min-w-0 items-baseline gap-2">
                  <PurposeFlower
                    mark={markOf(tx.purposeId)}
                    className="size-7 self-center"
                  />
                  <span className="min-w-0">{tx.purposeName}</span>
                </span>
                <span className="min-w-0 border-l border-input pl-3 text-muted-foreground @max-[20rem]/reader:w-full @max-[20rem]/reader:border-0 @max-[20rem]/reader:pl-0 @min-[60rem]/reader:border-0 @min-[60rem]/reader:pl-0">
                  {tx.fundingSourceName}
                </span>
              </span>
              <time
                dateTime={tx.date}
                className="w-full pl-9 text-muted-foreground @max-[20rem]/reader:pl-0 @min-[60rem]/reader:order-first @min-[60rem]/reader:pl-0"
              >
                {formatDateTime(tx.date).replace(" ", " · ")}
              </time>
            </li>
          );
        })}
      </ul>
      {visibleCount < transactions.length && (
        <Button
          variant="outline"
          className="mx-auto mt-4 flex h-auto min-h-12 border-input px-7 text-[1.0625rem] text-brand"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
        >
          {t("publicReport.list.showMore")}
        </Button>
      )}
    </>
  );
}
