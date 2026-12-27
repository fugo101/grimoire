import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MonthComparison } from "@/components/month-comparison";
import { MonthSeal } from "@/features/overview/month-seal";
import { PurposeRanking } from "@/features/overview/purpose-ranking";
import { SixMonths } from "@/features/overview/six-months";
import { PublicTotalCard } from "@/features/public-report/public-total-card";
import type { PurposeTotal } from "@/lib/types";
import { withIntl } from "@/test/intl";

const html = (node: React.ReactNode) => renderToStaticMarkup(withIntl(node));
/** What a reader sees: tags dropped, entities back to characters. */
const text = (node: React.ReactNode) =>
  html(node)
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

/**
 * The sentences are written out literally rather than read from the catalog:
 * they are assembled from an ICU `select`, a component and a number, and it is
 * the assembled result that has to read right.
 */
describe("MonthComparison", () => {
  const compare = (total: number, previousTotal: number) =>
    text(
      <MonthComparison
        total={total}
        previousTotal={previousTotal}
        noneLastMonth="không có gì để so"
      />
    );

  it("says how much more or less than last month, with the percentage", () => {
    expect(compare(1_500_000, 1_000_000)).toBe(
      "Nhiều hơn tháng trước 500.000 ₫ (50%)"
    );
    expect(compare(750_000, 1_000_000)).toBe(
      "Ít hơn tháng trước 250.000 ₫ (25%)"
    );
  });

  it("does not call a small change 0%", () => {
    expect(compare(1_001_000, 1_000_000)).toBe(
      "Nhiều hơn tháng trước 1.000 ₫ (<1%)"
    );
  });

  it("handles an identical month and one with nothing to compare to", () => {
    expect(compare(5, 5)).toBe("Bằng đúng tháng trước");
    expect(compare(5, 0)).toBe("không có gì để so");
  });
});

describe("PublicTotalCard", () => {
  const card = (previousTotal: number | null, total = 2_000, count = 2) =>
    text(
      <PublicTotalCard
        total={total}
        previousTotal={previousTotal}
        count={count}
      />
    );

  it("keeps its own wording, distinct from the dashboard's", () => {
    expect(card(1_000)).toContain("Nhiều hơn tháng trước 1.000 ₫ (100%)");
    expect(card(0, 0, 0)).toContain("Tháng trước không có khoản chi nào");
    expect(card(0, 0, 0)).toContain("Không có khoản chi nào");
    expect(card(1, 1, 1234)).toContain("1.234 khoản chi");
  });

  it("shows no comparison when the view is not a single month", () => {
    expect(card(null)).not.toMatch(/tháng trước/i);
    // The control: the rest of the card still renders.
    expect(card(null)).toContain("2 khoản chi");
  });
});

const items: PurposeTotal[] = [
  {
    id: "a",
    name: "Mục A",
    total: 990,
    byFundingSource: [
      { id: "s", name: "Nguồn S", total: 700 },
      { id: "t", name: "Nguồn T", total: 290 },
    ],
  },
  {
    id: "b",
    name: "Mục B",
    total: 10,
    byFundingSource: [{ id: "s", name: "Nguồn S", total: 10 }],
  },
];
const markOf = (id: string) => (id === "a" ? 3 : 16);

describe("MonthSeal", () => {
  const seal = (list: PurposeTotal[], total: number, count: number) => (
    <MonthSeal
      month="2026-02"
      total={total}
      count={count}
      items={list}
      markOf={markOf}
      turnFrom={0}
    />
  );

  it("draws one stroke per transaction and a band per Purpose in its own hue", () => {
    const out = html(seal(items, 1000, 38));
    expect(out.match(/data-stroke/g)).toHaveLength(38);
    expect(out.match(/<title>/g)).toHaveLength(2);
    expect(out).toContain("var(--p3)");
    expect(out).toContain("var(--p16)");
  });

  it("says in text what the drawing shows", () => {
    const out = text(seal(items, 1000, 38));
    for (const words of [
      "1.000 ₫",
      "38 khoản chi",
      "1 vạch ngoài = 1 khoản chi",
      "Mục A 99%",
      "Mục B 1%",
    ])
      expect(out).toContain(words);
  });

  it("is a plain drawing with nothing to open in a month with no spending", () => {
    const out = html(seal([], 0, 0));
    expect(out).not.toContain("<button");
    expect(out).not.toContain("data-stroke");
    expect(text(seal([], 0, 0))).toContain("0 khoản chi");
    // The control: with spending it is a button.
    expect(html(seal(items, 1000, 1))).toContain("<button");
  });
});

describe("PurposeRanking", () => {
  const ranking = (openFirst: boolean) =>
    html(
      <PurposeRanking
        month="2026-02"
        items={items}
        total={1000}
        markOf={markOf}
        openFirst={openFirst}
      />
    );

  it("links each Purpose to its own transactions of that month", () => {
    expect(ranking(true).match(/href="[^"]+"/g)).toEqual([
      'href="/dashboard/transactions?fromMonth=2026-02&amp;toMonth=2026-02&amp;purpose=a"',
      'href="/dashboard/transactions?fromMonth=2026-02&amp;toMonth=2026-02&amp;purpose=b"',
    ]);
  });

  it("offers a split only where there is one, open or closed as asked", () => {
    expect(ranking(true).match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(ranking(true)).not.toMatch(/<ul[^>]*hidden/);
    expect(ranking(false).match(/aria-expanded="false"/g)).toHaveLength(1);
    expect(ranking(false)).toMatch(/<ul[^>]*hidden/);
  });
});

describe("SixMonths", () => {
  it("draws every month from zero against the largest, with its figure", () => {
    const series = [0, 50, 200].map((total, i) => ({
      month: `2026-0${i + 1}`,
      total,
    }));
    const out = html(<SixMonths series={series} />);
    expect(out.match(/width:[\d.]+%/g)).toEqual([
      "width:0%",
      "width:25%",
      "width:100%",
    ]);
    expect(text(<SixMonths series={series} />)).toContain("03/2026200 ₫");
  });
});
