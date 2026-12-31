import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { useTable, type SortingState } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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

  /**
   * The row just edited. The sheet closes before the list is fetched again, and
   * the new list may be without it: moved to another month, or out of the
   * filter. Whatever stands in its place then takes the focus.
   */
  const edited = useRef<{ id: string; index: number } | null>(null);
  useEffect(() => {
    const was = edited.current;
    if (!was || transactions.some((row) => row.id === was.id)) return;
    edited.current = null;
    const frame = requestAnimationFrame(() => {
      const next = rowToFocus(listed.current, { ...was, deleted: false });
      flushSync(() => setFocusId(next));
      // Only if it went with the row. A sheet still closing asks for it itself.
      if (document.activeElement !== document.body) return;
      const target = next
        ? section.current?.querySelector<HTMLElement>(`[data-row="${next}"]`)
        : fallbackFocus.current;
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [transactions, fallbackFocus]);

  function changed(deleted: boolean) {
    if (!opened) return;
    const change = { id: opened.row.id, index: opened.index, deleted };
    edited.current = deleted ? null : change;
    // A deleted row is out of the cache by now but still drawn: React Query
    // tells its observers on a timer, and this one is queued behind that.
    setTimeout(() => {
      // The row has to be in the page before the closing sheet asks for it.
      flushSync(() => setFocusId(rowToFocus(listed.current, change)));
      setOpened(null);
    });
  }

  function closed() {
    // The row can have left the list while its sheet was open, when it turned
    // out to be deleted on another device. That is a delete to this list too.
    if (opened && !listed.current.includes(opened.row.id)) changed(true);
    else setOpened(null);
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
        size="sm"
        aria-pressed={Boolean(sorted)}
        aria-label={
          sorted
            ? t("transactions.sorted", { column: label, direction: sorted })
            : label
        }
        className={className}
        onClick={column?.getToggleSortingHandler()}
      >
        {label}
        <Icon aria-hidden className="size-3.5" />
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
                "flex flex-wrap items-center justify-between gap-2 py-[max(0.5rem,22px-0.875rem)]",
                LEDGER_GRID
              )}
            >
              {heading("date", t("transactions.columns.date"), "w-fit")}
              <span className="text-small font-semibold @max-[43rem]:hidden">
                {t("transactions.columns.note")}
              </span>
              {heading(
                "purpose",
                t("dimensions.purpose.plural"),
                "w-fit @max-[43rem]:hidden"
              )}
              {heading(
                "fundingSource",
                t("dimensions.fundingSource.plural"),
                "w-fit @max-[43rem]:hidden"
              )}
              {heading(
                "amount",
                t("transactions.columns.amount"),
                "ml-auto w-fit justify-self-end"
              )}
            </div>
            <LedgerRows
              rows={rows}
              pinnedId={focusId}
              onOpen={(row, index) => {
                edited.current = null;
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
        onClose={closed}
        onChanged={changed}
        finalFocus={focusAfterSheet}
      />
    </>
  );
}

/** The list before it is known: a screenful of rows, each as tall as most. */
export function LedgerSkeleton() {
  const t = useTranslations("transactions");
  return (
    <section aria-label={t("title")} className="@container panel py-1">
      <div className="flex h-11 items-center justify-between text-small">
        <Skeleton className="w-[4em]" />
        <Skeleton className="w-[4em]" />
      </div>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="border-t py-3">
          <p className="flex items-baseline justify-between gap-x-3">
            <Skeleton className={i % 3 ? "w-[9em]" : "w-[12em]"} />
            <Amount value={undefined} />
          </p>
          <p className="mt-0.5 text-small @min-[43rem]:hidden">
            <Skeleton className="w-[14em]" />
          </p>
        </div>
      ))}
    </section>
  );
}
