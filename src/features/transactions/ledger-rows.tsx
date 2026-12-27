import { useEffect, useRef, useState } from "react";
import {
  defaultRangeExtractor,
  useWindowVirtualizer,
} from "@tanstack/react-virtual";
import { LedgerRow } from "@/features/transactions/ledger-row";
import { useToday } from "@/hooks/use-today";
import type { TransactionTableRow } from "@/lib/types";

const ESTIMATED_ROW_HEIGHT = 64;

/**
 * The ledger's rows, virtualized against the window: the page itself scrolls,
 * and a second scroller inside a scrolling page is what makes a list feel
 * stuck. Rows are as tall as their text needs, so each is measured, and the
 * measurements are kept by transaction so sorting does not mix them up.
 */
export function LedgerRows({
  rows,
  pinnedId,
  onOpen,
}: {
  rows: TransactionTableRow[];
  /** A row to keep drawn however far off screen, so it can take the focus. */
  pinnedId: string | null;
  onOpen: (row: TransactionTableRow, index: number) => void;
}) {
  /*
   * Opted out of the React Compiler. The virtualizer is one object whose
   * identity never changes while its *contents* change on every scroll, and
   * `getVirtualItems()` is read during render. Compiled, this component's
   * output was memoised on inputs that never changed, so the list rendered
   * its first screen of rows and then nothing more no matter how far the
   * page scrolled — a long blank page below nine rows, seen on a phone under
   * #138 and reproduced in a headless browser. `useVirtualizer` is on the
   * compiler's known-incompatible list and is skipped by itself;
   * `useWindowVirtualizer` is not, so this has to say so.
   */
  "use no memo";
  const today = useToday();
  const listRef = useRef<HTMLUListElement>(null);

  /**
   * The list's distance from the top of the document, which the window
   * virtualizer needs to place rows. Everything above the list can change
   * height (a filter button wrapping, the chart's labels, a font arriving),
   * and each of those changes the body's height too, so that is what is
   * watched.
   */
  const [scrollMargin, setScrollMargin] = useState(0);
  useEffect(() => {
    const measure = () => {
      const top = listRef.current?.getBoundingClientRect().top ?? 0;
      setScrollMargin(Math.round(top + window.scrollY));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, []);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    getItemKey: (index) => rows[index].id,
    overscan: 10,
    rangeExtractor: (range) => {
      const indexes = defaultRangeExtractor(range);
      const pinned = rows.findIndex((row) => row.id === pinnedId);
      return pinned < 0 || indexes.includes(pinned)
        ? indexes
        : [...indexes, pinned].sort((a, b) => a - b);
    },
    scrollMargin,
    // There is no window to measure during SSR, and the default zero height
    // would render no rows at all on the server.
    initialRect: { width: 0, height: 900 },
  });

  return (
    <ul
      ref={listRef}
      className="relative"
      style={{ height: virtualizer.getTotalSize() }}
    >
      {virtualizer.getVirtualItems().map((item) => {
        const row = rows[item.index];
        return (
          <li
            key={row.id}
            data-index={item.index}
            ref={(el) => virtualizer.measureElement(el)}
            aria-setsize={rows.length}
            aria-posinset={item.index + 1}
            className="absolute top-0 left-0 w-full border-t"
            style={{ transform: `translateY(${item.start - scrollMargin}px)` }}
          >
            <LedgerRow
              row={row}
              today={today}
              sameDay={
                rows[item.index - 1]?.date.slice(0, 10) ===
                row.date.slice(0, 10)
              }
              onOpen={() => onOpen(row, item.index)}
            />
          </li>
        );
      })}
    </ul>
  );
}
