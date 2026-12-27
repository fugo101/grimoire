import {
  createSortedRowModel,
  rowSortingFeature,
  tableFeatures,
  type ColumnDef,
} from "@tanstack/react-table";
import type { TransactionTableRow } from "@/lib/types";

/**
 * v9 bundles nothing by default: a feature that is not registered here simply
 * has no API on the table, so this list is the table's capability surface.
 * Sorting is all the ledger does with it: filtering happens in SQL, and the
 * rows are virtualized rather than paginated.
 *
 * No `sortFns` registry, because no column needs one: every text column brings
 * its own comparison, and the number column gets the library's `sortFn_basic`,
 * which is never looked up here. A text column added without a `sortFn` would
 * need `text` and `alphanumeric` registered.
 */
export const ledgerFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});

const byName =
  (key: "purposeName" | "fundingSourceName") =>
  (
    a: { original: TransactionTableRow },
    b: { original: TransactionTableRow }
  ): number =>
    a.original[key].localeCompare(b.original[key], "vi");

/**
 * What the ledger can be ordered by, in the order the headings show it. The
 * rows draw themselves (`ledger-row.tsx`), so a column here has no cell.
 */
export const LEDGER_COLUMNS: ColumnDef<
  typeof ledgerFeatures,
  TransactionTableRow
>[] = [
  {
    id: "date",
    accessorKey: "date",
    sortDescFirst: true,
    // Matches the SQL ordering: date with createdAt as the tie-break.
    sortFn: (a, b) =>
      a.original.date.localeCompare(b.original.date) ||
      a.original.createdAt.localeCompare(b.original.createdAt),
  },
  { id: "purpose", accessorKey: "purposeName", sortFn: byName("purposeName") },
  {
    id: "fundingSource",
    accessorKey: "fundingSourceName",
    sortFn: byName("fundingSourceName"),
  },
  { id: "amount", accessorKey: "amount" },
];
