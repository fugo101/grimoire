import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import { formatTime } from "@/lib/format";
import { useFormatters } from "@/hooks/use-formatters";
import type { TransactionTableRow } from "@/lib/types";

const PAGE_SIZE = 50;

/**
 * The shared report's list of individual entries.
 *
 * Not the dashboard's table, and not virtualized: virtualization would cost
 * the browser's own find-on-page, a real tool for someone scanning for one
 * amount. A long history is bounded instead by rendering 50 rows at a time
 * behind "show more", so a low-end phone never lays out hundreds of rows on
 * open. Only rendering is limited; totals, the breakdown and the chart are
 * computed from the full list by the caller. The caller keys this component
 * on the search params, so a month or filter change starts again at 50.
 *
 * The table it replaces declared its columns in pixels (a 620px minimum), so
 * it scrolled sideways on a phone and on a desktop.
 */
export function PublicTransactionList({
  transactions,
}: {
  transactions: TransactionTableRow[];
}) {
  const t = useTranslations();
  const { formatRelativeDay, formatVND } = useFormatters();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  if (transactions.length === 0) {
    return (
      <Empty>
        <EmptyTitle>{t("publicReport.list.emptyTitle")}</EmptyTitle>
        <EmptyDescription>
          {t("publicReport.list.emptyDescription")}
        </EmptyDescription>
      </Empty>
    );
  }

  return (
    <>
      <ul className="space-y-2">
        {transactions.slice(0, visibleCount).map((tx) => (
          <li key={tx.id}>
            <Item variant="outline" className="items-start">
              <ItemContent className="min-w-0 flex-[1_1_8rem]">
                <ItemTitle className="line-clamp-none block w-auto text-base leading-snug wrap-anywhere">
                  {tx.note || t("common.noNote")}
                </ItemTitle>
                <ItemDescription className="line-clamp-none text-[0.9375rem] wrap-anywhere">
                  {tx.purposeName} · {tx.fundingSourceName}
                </ItemDescription>
                <ItemDescription className="line-clamp-none text-[0.9375rem] wrap-anywhere">
                  {formatRelativeDay(tx.date)} · {formatTime(tx.date)}
                </ItemDescription>
              </ItemContent>
              {/* The amount is what people came to read, so it gets the weight. */}
              <span className="ml-auto max-w-full min-w-0 text-right text-lg font-semibold wrap-anywhere tabular-nums">
                {formatVND(tx.amount)}
              </span>
            </Item>
          </li>
        ))}
      </ul>
      {visibleCount < transactions.length && (
        <Button
          variant="outline"
          className="min-h-11 w-full"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
        >
          {t("publicReport.list.showMore")}
        </Button>
      )}
    </>
  );
}
