import { describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DimensionChips } from "@/features/dimensions/dimension-chips";
import { PURPOSE_COPY } from "@/features/dimensions/dimension-copy";
import { ExpenseChartCard } from "@/features/transactions/expense-chart-card";
import { Ledger } from "@/features/transactions/ledger";
import { PeriodChart } from "@/features/transactions/period-chart";
import { TransactionFilters } from "@/features/transactions/transaction-filters";
import type { TransactionSearch } from "@/lib/search-params";
import type { PurposeListItem, TransactionTableRow } from "@/lib/types";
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
  markup.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<");
const label = (markup: string, part: string) =>
  [...markup.matchAll(/aria-label="([^"]*)"/g)]
    .map((m) => m[1])
    .find((l) => l.includes(part));

const purposes: PurposeListItem[] = [
  { id: "p1", name: "Mục A", createdAt: "2026-01-01 00:00:00", mark: 0 },
  { id: "p2", name: "Mục B", createdAt: "2026-01-02 00:00:00", mark: 1 },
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
        transactions={transactions}
        fromMonth={fromMonth}
        toMonth={toMonth}
        firstMonth="2025-01"
      />
    );

  it("says how many periods there are and which one is highest", () => {
    const shown = chart([
      { amount: 1_000_000, date: "2026-01-06T08:00" },
      { amount: 5_000, date: "2026-01-20T08:00" },
    ]);
    // 1 January 2026 is a Thursday, so the month touches ISO weeks 1 to 5.
    expect(text(shown)).toContain("5 tuần · Cao nhất T2 1.000.000 ₫");
    expect(label(shown, "Tổng chi")).toBe(
      "Tổng chi theo thời gian, 5 tuần, cao nhất T2, 1.000.000 ₫"
    );
    expect(shown.match(/data-bar/g)).toHaveLength(5);
    // The second one is 0.5% of the first: marked, and explained.
    expect(shown.match(/data-tiny/g)).toHaveLength(1);
    expect(text(shown)).toContain("Có chi dưới 2% mức cao nhất");
  });

  it("claims no highest period when nothing was spent", () => {
    const shown = chart([]);
    expect(text(shown)).toContain("5 tuần · 0 ₫");
    expect(text(shown)).not.toContain("Cao nhất");
    expect(shown).not.toContain("data-tiny");
  });

  it("adds the year to a week once the range spans two", () => {
    const rows = [{ amount: 1_000, date: "2025-11-12T08:00" }];
    expect(text(chart(rows, "2025-11", "2026-01"))).toContain("T46/25");
    expect(text(chart(rows, "2025-10", "2025-11"))).toContain("T46 ");
  });

  it("draws a long range as one path, not an element per bar", () => {
    const shown = chart(
      [{ amount: 1_000, date: "2025-02-10T08:00" }],
      "2025-01",
      "2026-06"
    );
    expect(shown).not.toContain("data-bar");
    expect(shown).toContain('class="fill-brand"');
  });

  it("names the unit in words, not by its value", () => {
    expect(text(chart([]))).toContain(
      messages.transactions.chart.granularity.week
    );
    expect(text(chart([]))).not.toMatch(/\bweek\b/);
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

  it("shows what each filter is set to", () => {
    expect(text(filters({}))).toBe("Tất cả thời gianMục đích chiNguồn tiền");
    expect(
      text(
        filters({
          fromMonth: "2026-11",
          toMonth: "2026-12",
          purpose: "p2",
          fundingSource: "f1",
        })
      )
    ).toBe("11/2026 – 12/2026Mục BNguồn A");
    expect(label(filters({}), "Mục đích chi")).toBe("Mục đích chi, Tất cả");
  });

  it("collapses one month and spells out an open end", () => {
    const range = (search: TransactionSearch) =>
      label(filters(search), "Thời gian");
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
    date: "2026-01-06T08:30",
    purposeId: "p2",
    purposeName: "Mục B",
    fundingSourceId: "f1",
    fundingSourceName: "Nguồn A",
    createdAt: "2026-01-06 01:30:00",
    ...over,
  });
  const ledger = html(
    <Ledger
      transactions={[
        row({}),
        row({ id: "t2", note: "", date: "2026-01-05T09:00" }),
      ]}
      purposes={purposes}
      fundingSources={fundingSources}
    />
  );

  it("renders the first screen on the server, in the order it was given", () => {
    const shown = text(ledger);
    expect(shown).toContain("Cà phê");
    expect(shown).toContain("45.000 ₫");
    expect(shown.indexOf("Cà phê")).toBeLessThan(
      shown.indexOf(messages.common.noNote)
    );
    expect(ledger).toContain("var(--p1)");
  });

  it("names the row a button opens, for a screen reader", () => {
    expect(label(ledger, "Cà phê")).toBe("Sửa, Xoá, Cà phê, 45.000 ₫");
    // The control: a row without a note is still named, not blank.
    expect(label(ledger, messages.common.noNote)).toBe(
      "Sửa, Xoá, Không có ghi chú, 45.000 ₫"
    );
  });

  it("says which heading the list is sorted by", () => {
    expect(label(ledger, "giảm dần")).toBe("Thời gian, giảm dần");
    expect(ledger.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(label(ledger, "Số tiền")).toBe("Số tiền");
  });
});

describe("DimensionChips", () => {
  it("wraps a name too long for the row instead of widening the page", () => {
    const chips = html(
      <DimensionChips
        required
        options={purposes}
        value={null}
        onChange={() => {}}
        copy={PURPOSE_COPY}
      />
    );
    expect(chips).toContain("whitespace-normal");
    expect(chips).toContain("max-w-full");
    expect(chips).not.toContain("whitespace-nowrap");
  });
});

/**
 * Still drawn on the Public Report. A Base UI `Select` takes its trigger label
 * from the `SelectValue` children function, so a wrong one is only seen by
 * rendering it.
 */
describe("ExpenseChartCard", () => {
  it("names the selected granularity in the select trigger, not its value", () => {
    const shown = text(html(<ExpenseChartCard>{() => null}</ExpenseChartCard>));
    expect(shown).toContain(messages.transactions.chart.granularity.week);
    expect(shown).not.toMatch(/\bweek\b/);
  });
});
