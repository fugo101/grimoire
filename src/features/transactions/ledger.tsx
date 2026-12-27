import { useState } from "react";
import { useTranslations } from "next-intl";
import { useTable, type SortingState } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LEDGER_GRID } from "@/features/transactions/ledger-row";
import { LedgerRows } from "@/features/transactions/ledger-rows";
import {
  LEDGER_COLUMNS,
  ledgerFeatures,
} from "@/features/transactions/table-features";
import { TransactionRecord } from "@/features/transactions/transaction-record";
import type { FundingSource } from "@/lib/db/schema";
import { markLookup } from "@/lib/purpose-marks";
import type { PurposeListItem, TransactionTableRow } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The SQL ordering the rows arrive in, so the first paint does not reshuffle. */
const NEWEST_FIRST: SortingState = [{ id: "date", desc: true }];

/** The transactions as a ruled list, with sortable headings from `book` up. */
export function Ledger({
  transactions,
  purposes,
  fundingSources,
}: {
  transactions: TransactionTableRow[];
  purposes: PurposeListItem[];
  fundingSources: FundingSource[];
}) {
  const t = useTranslations();
  const [opened, setOpened] = useState<TransactionTableRow | null>(null);
  const table = useTable({
    features: ledgerFeatures,
    data: transactions,
    columns: LEDGER_COLUMNS,
    initialState: { sorting: NEWEST_FIRST },
    // The list is always in some order; a third click must not drop it.
    enableSortingRemoval: false,
  });

  const heading = (id: string, label: string, className?: string) => {
    const column = table.getColumn(id);
    const sorted = column?.getIsSorted();
    const Icon = !sorted
      ? ChevronsUpDown
      : sorted === "asc"
        ? ArrowUp
        : ArrowDown;
    return (
      <Button
        variant="ghost"
        aria-pressed={Boolean(sorted)}
        aria-label={
          sorted
            ? t("transactions.sorted", { column: label, direction: sorted })
            : label
        }
        className={cn(
          "justify-self-start px-0 text-[0.8125rem] font-semibold hover:bg-transparent hover:text-brand aria-pressed:text-brand",
          className
        )}
        onClick={column?.getToggleSortingHandler()}
      >
        {label}
        <Icon aria-hidden className={cn(!sorted && "opacity-60")} />
      </Button>
    );
  };

  return (
    <section
      aria-label={t("transactions.title")}
      className="@container mt-3.5 border-t book:mt-4.5"
    >
      <div
        className={cn(
          "hidden flex-wrap items-center justify-between gap-x-3 border-b-3 border-double book:flex book:@min-[43rem]:grid",
          LEDGER_GRID
        )}
      >
        {heading("date", t("transactions.columns.date"))}
        <span className="text-[0.8125rem] font-semibold @max-[43rem]:hidden">
          {t("transactions.columns.note")}
        </span>
        {heading("purpose", t("dimensions.purpose.plural"))}
        {heading("fundingSource", t("dimensions.fundingSource.plural"))}
        {heading(
          "amount",
          t("transactions.columns.amount"),
          "justify-self-end"
        )}
      </div>
      <LedgerRows
        rows={table.getRowModel().rows.map((row) => row.original)}
        markOf={markLookup(purposes)}
        onOpen={setOpened}
      />
      <TransactionRecord
        row={opened}
        purposes={purposes}
        fundingSources={fundingSources}
        onClose={() => setOpened(null)}
      />
    </section>
  );
}
