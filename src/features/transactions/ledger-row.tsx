import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Amount } from "@/components/amount";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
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
  "@min-[43rem]:grid @min-[43rem]:grid-cols-[8rem_minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)_10rem] @min-[43rem]:gap-x-3";

/** Past this many letters the two names get a line each on a narrow list. */
const LONG_NAMES = 29;

/**
 * One transaction, the whole of it a button that opens its record: a line of
 * five columns where there is room, otherwise the note and the amount over a
 * line of details. The amount takes a line of its own when the note needs the
 * width. Long text is cut here and never in the record.
 *
 * The markup is in the order a phone shows it, which is also the order a screen
 * reader says it.
 */
export function LedgerRow({
  row,
  sameDay,
  onOpen,
}: {
  row: TransactionTableRow;
  /** The row above is of the same day, so this one need not show it again. */
  sameDay: boolean;
  onOpen: () => void;
}) {
  const t = useTranslations();
  const { formatRelativeDay } = useFormatters();
  const stacked =
    row.purposeName.length + row.fundingSourceName.length > LONG_NAMES;

  return (
    <button
      type="button"
      data-row={row.id}
      aria-haspopup="dialog"
      onClick={onOpen}
      className={cn(
        // The margins keep a row scrolled to clear of the phone's bottom bar.
        // Wider than its column by its padding, so that a focus outline or a
        // hover wash does not touch the words.
        "-mx-1.5 flex w-[calc(100%+0.75rem)] scroll-mt-4 scroll-mb-28 flex-wrap items-start gap-x-3 gap-y-0.5 px-1.5 py-3 text-left -outline-offset-2 hover:bg-accent desk:scroll-mb-4",
        LEDGER_GRID,
        "@min-[43rem]:items-center"
      )}
    >
      <span
        className={cn(
          "line-clamp-2 min-w-0 flex-[1_1_9rem] @min-[43rem]:col-start-2 @min-[43rem]:row-start-1",
          row.note ? "font-[525]" : "text-muted-foreground"
        )}
      >
        {row.note || t("common.noNote")}
      </span>
      <Amount
        value={row.amount}
        className={cn(
          "ml-auto font-[675] @min-[43rem]:col-start-5 @min-[43rem]:row-start-1 @min-[43rem]:justify-self-end",
          // Ten digits and more outgrow a narrow phone at large text sizes.
          row.amount >= 1e9 && "text-[length:min(1rem,9cqi)]"
        )}
      />

      <span
        className={cn(
          "flex w-full gap-2 text-small text-muted-foreground @min-[43rem]:contents",
          stacked ? "items-end" : "items-center"
        )}
      >
        <span
          className={cn(
            "flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 @min-[43rem]:contents",
            stacked && "flex-col items-start"
          )}
        >
          <time
            dateTime={row.date}
            className="flex flex-wrap gap-x-1.5 @min-[43rem]:col-start-1 @min-[43rem]:row-start-1 @min-[43rem]:justify-between"
          >
            <span className={cn(sameDay && "sr-only")}>
              {formatRelativeDay(row.date)}
            </span>{" "}
            <span className="@min-[43rem]:ml-auto">{formatTime(row.date)}</span>
          </time>
          <span className="line-clamp-2 max-w-full min-w-0 @min-[43rem]:col-start-3 @min-[43rem]:row-start-1">
            <span className="sr-only">{t("dimensions.purpose.plural")}: </span>
            <PurposeMark id={row.purposeId} />
            {row.purposeName}
          </span>
          <span
            className={cn(
              "line-clamp-2 max-w-full min-w-0 @min-[43rem]:col-start-4 @min-[43rem]:row-start-1",
              !stacked &&
                "border-l border-input pl-2 @max-[19rem]:border-0 @max-[19rem]:pl-0 @min-[43rem]:border-0 @min-[43rem]:pl-0"
            )}
          >
            <span className="sr-only">
              {t("dimensions.fundingSource.plural")}:{" "}
            </span>
            {row.fundingSourceName}
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-brand @min-[43rem]:hidden"
        />
      </span>
      <span className="sr-only">{t("transactions.openRecord")}</span>
    </button>
  );
}
