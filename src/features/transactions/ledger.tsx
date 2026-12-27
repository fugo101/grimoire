import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { useTable, type SortingState } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LEDGER_GRID } from "@/features/transactions/ledger-row";
import { LedgerRows } from "@/features/transactions/ledger-rows";
import {
  LEDGER_COLUMNS,
  ledgerFeatures,
} from "@/features/transactions/table-features";
import { TransactionRecord } from "@/features/transactions/transaction-record";
import type { FundingSource, Purpose } from "@/lib/db/schema";
import type { TransactionTableRow } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The SQL ordering the rows arrive in, so the first paint does not reshuffle. */
const NEWEST_FIRST: SortingState = [{ id: "date", desc: true }];

/**
 * Where focus belongs once the record sheet has changed the list: on the edited
 * transaction's own row while it is still listed, else on the row now where it
 * was, and after a delete failing that on the one before. `null` when the list
 * has no such row.
 */
export function rowToFocus(
  ids: readonly string[],
  { id, index, deleted }: { id: string; index: number; deleted: boolean }
): string | null {
  if (!deleted && ids.includes(id)) return id;
  return ids[index] ?? (deleted ? ids[index - 1] : undefined) ?? null;
}

/**
 * The transactions as a ruled list with sortable headings, and the sheet one of
 * them opens in. It stays mounted when nothing is listed: an edit or a delete
 * can empty the list while its sheet is still closing.
 */
export function Ledger({
  transactions,
  purposes,
  fundingSources,
  fallbackFocus,
  empty,
}: {
  transactions: TransactionTableRow[];
  purposes: Purpose[];
  fundingSources: FundingSource[];
  /** Takes the focus when there is no row left to give it to. */
  fallbackFocus: React.RefObject<HTMLElement | null>;
  /** Shown in the list's place when there is nothing to list. */
  empty: React.ReactNode;
}) {
  const t = useTranslations();
  const [opened, setOpened] = useState<{
    row: TransactionTableRow;
    index: number;
  } | null>(null);
  /** The row focus goes to when the sheet closes, wherever it now sits. */
  const [focusId, setFocusId] = useState<string | null>(null);
  const section = useRef<HTMLElement>(null);
  const table = useTable({
    features: ledgerFeatures,
    data: transactions,
    columns: LEDGER_COLUMNS,
    initialState: { sorting: NEWEST_FIRST },
    // The list is always in some order; a third click must not drop it.
    enableSortingRemoval: false,
  });
  const rows = table.getRowModel().rows.map((row) => row.original);

  const listed = useRef<string[]>([]);
  useLayoutEffect(() => {
    listed.current = rows.map((row) => row.id);
  });

  function changed(deleted: boolean) {
    if (!opened) return;
    const change = { id: opened.row.id, index: opened.index, deleted };
    // The refetched rows are in the cache by now but not drawn yet: React Query
    // tells its observers on a timer, and this one is queued behind that.
    setTimeout(() => {
      // The row has to be in the page before the closing sheet asks for it.
      flushSync(() => setFocusId(rowToFocus(listed.current, change)));
      setOpened(null);
    });
  }

  function focusAfterSheet() {
    const target = focusId
      ? section.current?.querySelector<HTMLElement>(`[data-row="${focusId}"]`)
      : fallbackFocus.current;
    if (!target) return true;
    const show = () => target.scrollIntoView({ block: "nearest" });
    show();
    // Rows measured on the way there move it, so it is looked for once more.
    setTimeout(show, 100);
    return target;
  }

  const heading = (id: string, label: string, className: string) => {
    const column = table.getColumn(id);
    const sorted = column?.getIsSorted();
    const Icon = !sorted ? ArrowUpDown : sorted === "asc" ? ArrowUp : ArrowDown;
    return (
      <Button
        variant="ghost"
        aria-pressed={Boolean(sorted)}
        aria-label={
          sorted
            ? t("transactions.sorted", { column: label, direction: sorted })
            : label
        }
        // Pulled out into the panel's inset, so the words line up with the rows'
        // while the current heading's fill keeps its room around them. In px:
        // the inset does not grow with the text, so neither may the pull.
        className={cn("gap-1 px-2.5", className)}
        onClick={column?.getToggleSortingHandler()}
      >
        {label}
        <Icon aria-hidden className="size-4" />
      </Button>
    );
  };

  return (
    <>
      {rows.length === 0 ? (
        <div className="panel">{empty}</div>
      ) : (
        <>
          {/* Only the rows near the screen exist, so there is no list to print. */}
          <p className="hidden panel print:block">
            {t("transactions.printNote")}
          </p>
          <section
            ref={section}
            aria-label={t("transactions.title")}
            className="@container panel py-1 print:hidden"
          >
            <div
              className={cn(
                "flex flex-wrap items-center justify-between gap-x-3 py-1",
                LEDGER_GRID
              )}
            >
              {heading(
                "date",
                t("transactions.columns.date"),
                "-ml-[10px] w-fit"
              )}
              <span className="text-small font-semibold @max-[43rem]:hidden">
                {t("transactions.columns.note")}
              </span>
              {heading(
                "purpose",
                t("dimensions.purpose.plural"),
                "-ml-[10px] w-fit @max-[43rem]:hidden"
              )}
              {heading(
                "fundingSource",
                t("dimensions.fundingSource.plural"),
                "-ml-[10px] w-fit @max-[43rem]:hidden"
              )}
              {heading(
                "amount",
                t("transactions.columns.amount"),
                "-mr-[10px] ml-auto w-fit justify-self-end"
              )}
            </div>
            <LedgerRows
              rows={rows}
              pinnedId={focusId}
              onOpen={(row, index) => {
                setFocusId(row.id);
                setOpened({ row, index });
              }}
            />
          </section>
        </>
      )}
      <TransactionRecord
        row={opened?.row ?? null}
        purposes={purposes}
        fundingSources={fundingSources}
        onClose={() => setOpened(null)}
        onChanged={changed}
        finalFocus={focusAfterSheet}
      />
    </>
  );
}
