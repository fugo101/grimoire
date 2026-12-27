import { useEffect, useRef, useState } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { LedgerRow } from "@/features/transactions/ledger-row";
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
  markOf,
  onOpen,
}: {
  rows: TransactionTableRow[];
  markOf: (purposeId: string) => number;
  onOpen: (row: TransactionTableRow) => void;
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
            className="absolute top-0 left-0 w-full"
            style={{ transform: `translateY(${item.start - scrollMargin}px)` }}
          >
            <LedgerRow
              row={row}
              mark={markOf(row.purposeId)}
              onOpen={() => onOpen(row)}
            />
          </li>
        );
      })}
    </ul>
  );
}
