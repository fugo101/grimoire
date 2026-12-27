import { describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Ledger, rowToFocus } from "@/features/transactions/ledger";
import { PeriodChart } from "@/features/transactions/period-chart";
import { TransactionFilters } from "@/features/transactions/transaction-filters";
import type { TransactionSearch } from "@/lib/search-params";
import type { TransactionTableRow } from "@/lib/types";
import { messages, withIntl } from "@/test/intl";

vi.mock("@/server/transactions.actions", () => ({}));

const html = (node: React.ReactNode) =>
  renderToStaticMarkup(
    withIntl(
      <QueryClientProvider client={new QueryClient()}>
        {node}
      </QueryClientProvider>
    )
  );
/** What a reader sees: tags dropped, entities back to characters. */
const text = (markup: string) =>
  markup
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<");
const label = (markup: string, part: string) =>
  [...markup.matchAll(/aria-label="([^"]*)"/g)]
    .map((m) => m[1])
    .find((l) => l.includes(part));

const purposes = [
  { id: "p1", name: "Mục A", createdAt: "2026-01-01 00:00:00" },
  { id: "p2", name: "Mục B", createdAt: "2026-01-02 00:00:00" },
];
const fundingSources = [
  { id: "f1", name: "Nguồn A", createdAt: "2026-01-01 00:00:00" },
];

describe("PeriodChart", () => {
  const chart = (
    transactions: { amount: number; date: string }[],
    fromMonth = "2026-01",
    toMonth = "2026-01"
  ) =>
    html(
      <PeriodChart
        title={messages.transactions.chart.shortTitle}
        transactions={transactions}
        fromMonth={fromMonth}
        toMonth={toMonth}
        firstMonth="2025-01"
        today="2026-12-27"
      />
    );

  it("writes a few periods out, a line each, the empty ones too", () => {
    const shown = chart([
      { amount: 1_000_000, date: "2026-01-06T08:00" },
      { amount: 5_000, date: "2026-01-20T08:00" },
    ]);
    // 1 January 2026 is a Thursday, so the month touches five weeks.
    expect(shown.match(/data-meter/g)).toHaveLength(5);
    expect(text(shown)).toContain("05/01 – 11/011.000.000\u00a0₫");
    expect(text(shown)).toContain("12/01 – 18/010\u00a0₫");
    // All of it is on screen, so there is no sheet to open.
    expect(text(shown)).not.toContain(messages.transactions.chart.detail.week);
  });

  it("names the peak and offers every figure once there are many", () => {
    const shown = chart(
      [{ amount: 1_000, date: "2025-02-10T08:00" }],
      "2025-01",
      "2026-06"
    );
    expect(shown.match(/data-meter/g)).toBeNull();
    expect(text(shown)).toContain("Cao nhất · ");
    expect(text(shown)).toContain(messages.transactions.chart.detail.week);
  });
});

describe("TransactionFilters", () => {
  const filters = (search: TransactionSearch) =>
    html(
      <TransactionFilters
        search={search}
        purposes={purposes}
        fundingSources={fundingSources}
        firstMonth="2026-01"
        rangeRef={createRef()}
        onChange={() => {}}
      />
    );
  const chosen = (markup: string) => markup.match(/data-set=""/g)?.length ?? 0;

  it("shows what each filter is set to, and marks the ones that are", () => {
    expect(text(filters({}))).toBe("Tất cả thời gianMục đích chiNguồn tiền");
    expect(chosen(filters({}))).toBe(0);
    const set = filters({
      fromMonth: "2026-12",
      toMonth: "2026-12",
      purpose: "p2",
      fundingSource: "f1",
    });
    expect(text(set)).toBe("12/2026Mục BNguồn A");
    expect(chosen(set)).toBe(3);
    expect(label(filters({}), "Mục đích chi")).toBe("Mục đích chi, Tất cả");
  });

  it("gives each filter a line once one value is long", () => {
    const stacked = (search: TransactionSearch) =>
      /^<div class="[^"]*flex-col/.test(filters(search));
    expect(stacked({ purpose: "p1" })).toBe(false);
    expect(stacked({ fromMonth: "2026-11", toMonth: "2026-12" })).toBe(true);
  });

  it("collapses one month and spells out an open end", () => {
    const range = (search: TransactionSearch) =>
      label(filters(search), "Thời gian,");
    expect(range({ fromMonth: "2026-12", toMonth: "2026-12" })).toBe(
      "Thời gian, 12/2026"
    );
    expect(range({ fromMonth: "2026-11" })).toBe("Thời gian, Từ 11/2026");
    expect(range({ toMonth: "2026-11" })).toBe("Thời gian, Đến 11/2026");
  });

  it("does not read a value that names nothing as everything", () => {
    const stale = text(filters({ purpose: "gone", fundingSource: "gone" }));
    expect(stale).toContain(messages.dimensions.purpose.unknown);
    expect(stale).toContain(messages.dimensions.fundingSource.unknown);
  });
});

describe("Ledger", () => {
  const row = (over: Partial<TransactionTableRow>): TransactionTableRow => ({
    id: "t1",
    amount: 45_000,
    note: "Cà phê",
    date: "2025-01-06T08:30",
    purposeId: "p2",
    purposeName: "Mục B",
    fundingSourceId: "f1",
    fundingSourceName: "Nguồn A",
    createdAt: "2025-01-06 01:30:00",
    ...over,
  });
  const ledgerOf = (rows: TransactionTableRow[]) =>
    html(
      <Ledger
        transactions={rows}
        purposes={purposes}
        fundingSources={fundingSources}
        fallbackFocus={createRef()}
        empty="nothing here"
      />
    );
  const ledger = ledgerOf([
    row({}),
    row({ id: "t2", note: "", date: "2025-01-06T07:00" }),
    row({ id: "t3", date: "2025-01-05T09:00" }),
  ]);
  const rows = ledger.match(/<button[^>]*data-row[\s\S]*?<\/button>/g) ?? [];

  it("renders the first screen on the server, in the order it was given", () => {
    expect(rows).toHaveLength(3);
    expect(text(rows[0]!)).toContain("Cà phê");
    expect(text(rows[1]!)).toContain(messages.common.noNote);
    expect(rows[0]).toContain("data-mark");
  });

  it("reads a whole row as what it shows, then what pressing it does", () => {
    expect(text(rows[0]!)).toBe(
      "Cà phê45.000\u00a0₫06/01/2025 08:30Mục đích chi: Mục BNguồn tiền: Nguồn ASửa, Xoá"
    );
    expect(rows[0]).not.toContain("aria-label");
  });

  it("hides a day repeated from the row above, but not from a reader", () => {
    const day = (markup: string) =>
      markup.match(/<span class="([^"]*)">0\d\/01\/2025/)?.[1];
    expect(day(rows[0]!)).toBe("");
    expect(day(rows[1]!)).toBe("sr-only");
    expect(day(rows[2]!)).toBe("");
  });

  it("says which heading the list is sorted by", () => {
    expect(label(ledger, "giảm dần")).toBe("Thời gian, giảm dần");
    expect(ledger.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(label(ledger, "Số tiền")).toBe("Số tiền");
  });

  it("shows the given note, and no headings, when nothing is listed", () => {
    expect(text(ledgerOf([]))).toBe("nothing here");
  });
});

describe("rowToFocus", () => {
  const after = (
    ids: string[],
    index: number,
    { deleted = false, id = "b" } = {}
  ) => rowToFocus(ids, { id, index, deleted });

  it("follows an edited transaction to wherever it now is", () => {
    expect(after(["b", "a", "c"], 1)).toBe("b");
  });

  it("takes the row now in its place once it is filtered out", () => {
    expect(after(["a", "c"], 1)).toBe("c");
    expect(after(["a"], 1)).toBeNull();
    expect(after([], 0)).toBeNull();
  });

  it("after a delete takes the next row, else the previous one", () => {
    expect(after(["a", "c"], 1, { deleted: true })).toBe("c");
    expect(after(["a"], 1, { deleted: true })).toBe("a");
    expect(after([], 0, { deleted: true })).toBeNull();
  });
});
