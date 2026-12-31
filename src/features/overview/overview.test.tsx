import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MonthComparison } from "@/components/month-comparison";
import { monthSoFar } from "@/features/overview/month-days";
import { MonthRing } from "@/features/overview/month-ring";
import { PurposeRanking } from "@/features/overview/purpose-ranking";
import { SixMonths } from "@/features/overview/six-months";
import { purposeTone } from "@/lib/purpose-tone";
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
        month="2026-01"
        total={total}
        previousTotal={previousTotal}
      />
    );

  it("says how much more or less, then what the whole month before was", () => {
    expect(compare(1_500_000, 1_000_000)).toBe(
      "Nhiều hơn tháng trước (50%)500.000\u00a0₫Cả tháng 12/20251.000.000\u00a0₫"
    );
    expect(compare(750_000, 1_000_000)).toContain(
      "Ít hơn tháng trước (25%)250.000\u00a0₫"
    );
  });

  it("does not call a small change 0%, nor a huge one a percentage", () => {
    expect(compare(1_001_000, 1_000_000)).toContain("(<1%)1.000\u00a0₫");
    expect(compare(12_000_000, 1_000_000)).toContain("(gấp khoảng 12 lần)");
  });

  it("handles an identical month and ones with nothing to compare", () => {
    expect(compare(5, 5)).toContain("Bằng đúng tháng trước");
    expect(compare(5, 0)).toBe("Tháng trước không có khoản chi nào");
    expect(compare(0, 0)).toBe("");
  });
});

describe("monthSoFar", () => {
  it("counts only the days that have happened in the current month", () => {
    expect(monthSoFar("2026-12", "2026-12-07", "2026-12-07")).toEqual({
      days: 7,
      until: "07/12",
    });
  });

  it('does not say "up to today" over a payment entered for later', () => {
    expect(monthSoFar("2026-12", "2026-12-07", "2026-12-30")).toEqual({
      days: 7,
      until: null,
    });
  });

  it("counts the whole of any other month", () => {
    expect(monthSoFar("2028-02", "2028-03-01", null)).toEqual({
      days: 29,
      until: null,
    });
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

describe("MonthRing", () => {
  const ring = (
    list: PurposeTotal[],
    total: number,
    { count = 38, until = null as string | null, settle = false } = {}
  ) => (
    <MonthRing
      month="2026-02"
      until={until}
      total={total}
      count={count}
      items={list}
      settle={settle}
    />
  );

  it("draws a band per Purpose in its own colour and labels the large one", () => {
    const out = html(ring(items, 1000));
    expect(out).toContain(`--tone:${purposeTone("a")}`);
    expect(out).toContain(`--tone:${purposeTone("b")}`);
    expect(out.match(/<path[^>]*data-band=/g)).toHaveLength(2);
    expect(out.match(/<span[^>]*data-band=/g)).toHaveLength(1);
    expect(text(ring(items, 1000))).toContain("99%");
  });

  it("takes the pointer on its bands and labels, not on its hole", () => {
    const out = html(ring(items, 1000));
    expect(out).toMatch(/<button[^>]*class="pointer-events-none/);
    expect(out).toContain("[pointer-events:stroke]");
    expect(out).toContain("pointer-events-auto");
  });

  it("says the total and the count, and up to which day", () => {
    const running = text(ring(items, 1000, { until: "07/02" }));
    expect(running).toContain("Tổng chi đến 07/02");
    expect(running).toContain("1.000\u00a0₫");
    expect(running).toContain("38 khoản chi");
    expect(text(ring(items, 1000))).not.toContain("đến");
  });

  it("is a grey ring with nothing to press in an empty month", () => {
    const out = html(ring([], 0, { count: 0 }));
    expect(out).toContain("stroke-rail");
    expect(out).not.toContain("<button");
    expect(text(ring([], 0, { count: 0 }))).toBe("Tổng chi0\u00a0₫");
  });

  it("settles only when asked to", () => {
    expect(html(ring(items, 1000, { settle: true }))).toContain(
      "animate-settle motion-reduce:animate-none"
    );
    expect(html(ring(items, 1000))).not.toContain("animate-settle");
  });
});

describe("PurposeRanking", () => {
  const ranking = (openFirst: boolean, list = items) =>
    html(
      <QueryClientProvider client={new QueryClient()}>
        <PurposeRanking
          month="2026-02"
          items={list}
          total={1000}
          openFirst={openFirst}
        />
      </QueryClientProvider>
    );

  it("links each Purpose to its own transactions of that month", () => {
    expect(ranking(true).match(/href="[^"]+"/g)).toEqual([
      'href="/dashboard/transactions?fromMonth=2026-02&amp;toMonth=2026-02&amp;purpose=a"',
      'href="/dashboard/transactions?fromMonth=2026-02&amp;toMonth=2026-02&amp;purpose=b"',
    ]);
  });

  it("gives each line the id the ring sends focus to", () => {
    expect(ranking(true)).toMatch(/<li id="rank-a" tabindex="-1"/);
  });

  it("offers a split only where there is one, open or closed as asked", () => {
    expect(ranking(true).match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(ranking(true)).not.toContain("hidden print:block");
    expect(ranking(false).match(/aria-expanded="false"/g)).toHaveLength(1);
    // Closed on screen, still written out on paper.
    expect(ranking(false)).toContain("hidden print:block");
  });

  it("shows finer shares only in a long list", () => {
    const list = Array.from({ length: 7 }, (_, i) => ({
      ...items[1],
      id: `p${i}`,
      total: i === 0 ? 844 : 26,
    }));
    expect(ranking(false, list)).toContain("2,6%");
    expect(ranking(false, list.slice(0, 6))).not.toContain("2,6%");
  });

  it("gives a long name a line of its own, leaving the columns shared", () => {
    const long = { ...items[1], name: "Một tên mục đích chi rất là dài" };
    expect(ranking(false, [long])).toContain("@max-[27rem]:col-span-3");
    expect(ranking(false, [items[1]])).not.toContain("@max-[27rem]:col-span-3");
    expect(ranking(false, [long])).toContain("grid-cols-subgrid");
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
    expect(text(<SixMonths series={series} />)).toContain("03/2026200\u00a0₫");
  });
});
