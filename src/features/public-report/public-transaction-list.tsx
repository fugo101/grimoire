import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { LiquiGlass } from "@liqui-design/glass";
import { Amount } from "@/components/amount";
import { Button } from "@/components/ui/button";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import { entryTime, formatDay } from "@/lib/format";
import type { TransactionTableRow } from "@/lib/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 50;

/** Past this many letters the two names each take a line. */
const LONG_NAME = 24;

/** Rows already sorted by date, cut wherever the day changes. */
function groupByDay(rows: TransactionTableRow[]) {
  const days: { day: string; rows: TransactionTableRow[] }[] = [];
  for (const row of rows) {
    const day = row.date.slice(0, 10);
    const last = days.at(-1);
    if (last?.day === day) last.rows.push(row);
    else days.push({ day, rows: [row] });
  }
  return days;
}

/**
 * A day's heading, which stays while its payments pass under it. It is glass
 * only then: at rest, on paper and in the server's HTML it is plain, so
 * however long the list, one heading at most has a filter.
 */
function DayHeading({ children }: { children: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const day = ref.current?.parentElement;
    if (!day) return;
    // A line just above the window, which only the day now leaving it crosses.
    // The browser reports the crossing, so scrolling runs no script, and a
    // line at the top needs no new measuring when a phone's toolbar folds.
    const observer = new IntersectionObserver(
      (entries) => setStuck(entries.at(-1)?.isIntersecting ?? false),
      { rootMargin: "1px 0px -100% 0px" }
    );
    observer.observe(day);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        "sticky top-0 z-10 -mx-inset px-inset print:static print:bg-card",
        !stuck && "bg-card"
      )}
    >
      {stuck && (
        <LiquiGlass
          aria-hidden
          // A strip from edge to edge of its group: no corners, no flanks to
          // light, and no shadow to fall outside it.
          radius={0}
          corner="round"
          specular={0}
          blur={1}
          refraction={0}
          className="absolute inset-0 [--lq-rim-hi:transparent] [--lq-rim-lo:transparent] print:hidden"
        />
      )}
      <h3 className="relative border-b pt-2.5 pb-2">{children}</h3>
    </div>
  );
}

/**
 * The shared report's individual entries under the day they were paid. The
 * day's heading stays in view while its entries scroll past, so none of them
 * is ever on screen without a date.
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
}: {
  transactions: TransactionTableRow[];
}) {
  const t = useTranslations();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const firstNew = useRef<HTMLLIElement>(null);
  const firstNewId =
    visibleCount > PAGE_SIZE
      ? transactions[visibleCount - PAGE_SIZE]?.id
      : undefined;

  // Paper has no button to press, so all of it is there to print.
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
  const shownCount = printing ? transactions.length : visibleCount;

  // The button moves down or goes away, so the keyboard carries on from the
  // first row it added, scrolled clear of the day heading above it.
  useEffect(() => {
    if (visibleCount === PAGE_SIZE) return;
    firstNew.current?.focus({ preventScroll: true });
    firstNew.current?.scrollIntoView({ block: "nearest" });
  }, [visibleCount]);

  return (
    <>
      {groupByDay(transactions.slice(0, shownCount)).map(({ day, rows }) => (
        <div key={day}>
          <DayHeading>{formatDay(day)}</DayHeading>
          <ul>
            {rows.map((tx) => {
              const stacked =
                tx.purposeName.length > LONG_NAME ||
                tx.fundingSourceName.length > LONG_NAME;
              const entered = entryTime(tx.createdAt);
              return (
                <li
                  key={tx.id}
                  ref={tx.id === firstNewId ? firstNew : undefined}
                  tabIndex={tx.id === firstNewId ? -1 : undefined}
                  className="scroll-mt-16 border-t py-3 outline-offset-4 first:border-t-0 @min-[36rem]:grid @min-[36rem]:grid-cols-[4rem_1fr] @min-[36rem]:items-baseline @min-[36rem]:gap-x-4"
                >
                  <time
                    dateTime={tx.date}
                    className="block text-small text-muted-foreground @min-[36rem]:row-span-2"
                  >
                    <span className="sr-only">{formatDay(day)}, </span>
                    {tx.date.slice(11, 16)}
                  </time>
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="min-w-0 flex-[1_0_48%] font-medium wrap-anywhere">
                      {tx.note || t("common.noNote")}
                    </span>
                    <Amount value={tx.amount} className="ml-auto font-[675]" />
                  </p>
                  {/* The two answers bare: the mark tells them apart. */}
                  <p
                    className={cn(
                      "mt-0.5 flex flex-wrap gap-x-3 text-small text-muted-foreground",
                      stacked && "flex-col"
                    )}
                  >
                    <span className="min-w-0 wrap-anywhere">
                      <span className="sr-only">
                        {t("dimensions.purpose.plural")}:{" "}
                      </span>
                      <PurposeMark id={tx.purposeId} />
                      {tx.purposeName}
                    </span>
                    <span
                      className={cn(
                        "min-w-0 wrap-anywhere",
                        !stacked &&
                          "border-l pl-3 @max-[18rem]:border-0 @max-[18rem]:pl-0"
                      )}
                    >
                      <span className="sr-only">
                        {t("dimensions.fundingSource.plural")}:{" "}
                      </span>
                      {tx.fundingSourceName}
                    </span>
                  </p>
                  {/* In words, or it would pass for the payment's own time. */}
                  {entered && (
                    <p className="mt-0.5 text-small text-muted-foreground @min-[36rem]:col-start-2">
                      {entered.day === day
                        ? t("publicReport.list.entered", { time: entered.time })
                        : t("publicReport.list.enteredOn", {
                            time: entered.time,
                            day: formatDay(entered.day),
                          })}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {shownCount < transactions.length && (
        <Button
          // Printed if the rows are not, so nobody takes them for the whole.
          className="mt-3 w-full in-[.outdated]:[--lq-text:var(--placeholder)]"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
        >
          {t("publicReport.list.showMore", {
            count: transactions.length - shownCount,
          })}
        </Button>
      )}
    </>
  );
}
