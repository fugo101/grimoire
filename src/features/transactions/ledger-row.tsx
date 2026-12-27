import { useTranslations } from "next-intl";
import { Ellipsis } from "lucide-react";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import { useFormatters } from "@/hooks/use-formatters";
import { formatTime } from "@/lib/format";
import type { TransactionTableRow } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * The ledger's columns once it is wide enough to have them, shared by the
 * headings and every row. Each row is its own grid, because a virtualized row
 * is positioned on its own and there is no table layout to line them up.
 */
export const LEDGER_GRID =
  "@min-[43rem]:grid-cols-[6rem_1fr_18%_16%_9rem_2.75rem] @min-[43rem]:gap-x-2 @min-[55rem]:grid-cols-[9rem_1fr_17%_16%_10.5rem_2.75rem] @min-[55rem]:gap-x-3";

/**
 * One transaction: a line of six columns where there is room, otherwise the
 * note and the amount over a line of details, with the flower beside both. A
 * large amount or a long note puts the amount on a line of its own there.
 *
 * Long text is cut here and never in the record the "…" button opens.
 */
export function LedgerRow({
  row,
  mark,
  onOpen,
}: {
  row: TransactionTableRow;
  mark: number;
  onOpen: () => void;
}) {
  const t = useTranslations();
  const { formatRelativeDay, formatVND } = useFormatters();
  const isTall = row.amount >= 1e7 || row.note.length > 40;

  return (
    <div
      className={cn(
        "group/entry relative grid grid-cols-[1.6rem_1fr_auto_2.75rem] items-center gap-x-2 gap-y-1 border-b py-3",
        LEDGER_GRID,
        "@min-[43rem]:py-0.5 @min-[43rem]:hover:bg-accent",
        "@min-[55rem]:before:absolute @min-[55rem]:before:inset-y-0 @min-[55rem]:before:left-[9.1rem] @min-[55rem]:before:border-l @min-[55rem]:before:border-border"
      )}
    >
      <p
        className={cn(
          "col-start-2 row-start-1 line-clamp-3 min-w-0 wrap-anywhere @min-[43rem]:col-end-auto @min-[55rem]:line-clamp-1",
          isTall && "col-end-4",
          row.note
            ? "font-figure text-[0.9375rem] font-[510] @min-[55rem]:text-base"
            : "text-sm text-muted-foreground"
        )}
      >
        {row.note || t("common.noNote")}
      </p>

      {/* On a wide row a dotted line leads from the source to the figure. */}
      <span
        className={cn(
          "text-[0.9375rem] @min-[43rem]:col-start-4 @min-[43rem]:col-end-6 @min-[43rem]:row-start-1 @min-[43rem]:flex @min-[43rem]:w-full @min-[43rem]:items-baseline @min-[43rem]:justify-self-end @min-[55rem]:text-base",
          "@min-[43rem]:before:mr-2.5 @min-[43rem]:before:min-w-0 @min-[43rem]:before:flex-1 @min-[43rem]:before:border-b @min-[43rem]:before:border-dotted @min-[43rem]:before:border-muted-foreground",
          isTall
            ? "col-start-2 col-end-4 row-start-2 justify-self-start"
            : "col-start-3 row-start-1 justify-self-end"
        )}
      >
        <Amount value={row.amount} className="font-[580]" />
      </span>

      <div
        className={cn(
          "col-start-2 col-end-4 flex min-w-0 items-center gap-1.75 text-xs text-muted-foreground @max-[21rem]:flex-wrap @max-[21rem]:gap-y-0.5 @min-[43rem]:contents",
          isTall ? "row-start-3" : "row-start-2"
        )}
      >
        <time
          dateTime={row.date}
          className="flex shrink-0 gap-1 text-xs @max-[21rem]:w-full @min-[43rem]:col-start-1 @min-[43rem]:row-start-1 @min-[43rem]:flex-col @min-[43rem]:gap-0 @min-[43rem]:text-[0.8125rem] @min-[55rem]:flex-row @min-[55rem]:justify-between @min-[55rem]:pr-2.5"
        >
          <span className="font-semibold text-foreground">
            {formatRelativeDay(row.date)}
          </span>
          {formatTime(row.date)}
        </time>
        <span className="flex max-w-[45%] shrink-0 items-center gap-2 border-l pl-1.75 @max-[21rem]:border-0 @max-[21rem]:pl-0 @min-[43rem]:col-start-3 @min-[43rem]:row-start-1 @min-[43rem]:max-w-none @min-[43rem]:border-0 @min-[43rem]:pl-0 @min-[43rem]:text-[0.8125rem] @min-[43rem]:text-foreground">
          <PurposeFlower
            mark={mark}
            className="absolute top-1/2 left-0 size-6.5 -translate-y-1/2 @min-[43rem]:static @min-[43rem]:size-5 @min-[43rem]:translate-y-0 @min-[55rem]:size-6"
          />
          <span className="min-w-0 truncate @min-[43rem]:line-clamp-2 @min-[43rem]:whitespace-normal @min-[55rem]:line-clamp-1">
            {row.purposeName}
          </span>
        </span>
        <span className="min-w-0 truncate border-l pl-1.75 @max-[21rem]:flex-1 @min-[43rem]:z-1 @min-[43rem]:col-start-4 @min-[43rem]:row-start-1 @min-[43rem]:line-clamp-2 @min-[43rem]:max-w-full @min-[43rem]:justify-self-start @min-[43rem]:border-0 @min-[43rem]:bg-background @min-[43rem]:pr-2.5 @min-[43rem]:pl-0 @min-[43rem]:text-[0.8125rem] @min-[43rem]:whitespace-normal @min-[43rem]:group-hover/entry:bg-accent @min-[55rem]:line-clamp-1">
          {row.fundingSourceName}
        </span>
      </div>

      <Button
        variant="ghost"
        size="icon"
        aria-haspopup="dialog"
        aria-label={t("transactions.openRecord", {
          name: row.note || t("common.noNote"),
          amount: formatVND(row.amount),
        })}
        className={cn(
          "col-start-4 row-start-1 text-muted-foreground @min-[43rem]:col-start-6 @min-[43rem]:row-end-2",
          isTall ? "row-end-4" : "row-end-3"
        )}
        onClick={onOpen}
      >
        <Ellipsis className="size-5" />
      </Button>
    </div>
  );
}
