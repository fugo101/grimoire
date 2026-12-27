import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PublicMonthStepper } from "./public-month-stepper";
import { PublicFilter } from "./public-filter";
import { PublicRanking } from "./public-ranking";
import { PublicTotal } from "./public-total";
import { PublicTransactionList } from "./public-transaction-list";
import { PURPOSE_COPY } from "@/features/dimensions/dimension-copy";
import type { PurposeTotal, TransactionTableRow } from "@/lib/types";
import { messages, withIntl } from "@/test/intl";

function transactions(count: number): TransactionTableRow[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `transaction-${index}`,
    amount: 10_000,
    note: `Fake expense ${index}`,
    date: "2025-07-01T08:00",
    purposeId: "purpose",
    purposeName: "Sample purpose",
    fundingSourceId: "funding-source",
    fundingSourceName: "Sample funding source",
    createdAt: "2025-07-01T08:00",
  }));
}

function renderList(count: number) {
  return renderToStaticMarkup(
    withIntl(
      <PublicTransactionList
        transactions={transactions(count)}
        markOf={() => 0}
      />
    )
  );
}

describe("PublicTransactionList", () => {
  it("shows the first 50 of 120 transactions and offers to show more", () => {
    const html = renderList(120);
    expect(html.match(/<li\b/g)).toHaveLength(50);
    expect(html).toMatch(/<button\b[^>]*>Xem thêm<\/button>/);
  });

  it("shows all 50 transactions without a show-more control", () => {
    const html = renderList(50);
    expect(html.match(/<li\b/g)).toHaveLength(50);
    expect(html).not.toMatch(/<button\b/);
  });

  it("writes the whole date, whatever day it is read on", () => {
    expect(renderList(1)).toContain("01/07/2025 · 08:00");
  });

  it("offers to show more when just one transaction remains", () => {
    const html = renderList(51);
    expect(html.match(/<li\b/g)).toHaveLength(50);
    expect(html).toMatch(/<button\b[^>]*>Xem thêm<\/button>/);
  });
});

describe("PublicTotal", () => {
  it("shows the full amount and count for all 120 transactions", () => {
    const rows = transactions(120);
    const html = renderToStaticMarkup(
      withIntl(
        <PublicTotal
          total={rows.reduce((sum, row) => sum + row.amount, 0)}
          previousTotal={null}
          count={rows.length}
        />
      )
    );
    expect(html.replace(/<[^>]+>/g, "")).toContain("1.200.000 ₫");
    expect(html).toContain("120 khoản chi");
  });
});

describe("PublicMonthStepper", () => {
  it.each([true, false])(
    "shows the target month and reflects pending=%s on both step buttons",
    (pending) => {
      const html = renderToStaticMarkup(
        withIntl(
          <PublicMonthStepper
            current="2026-12"
            month="2025-07"
            pending={pending}
            onChange={() => {}}
          />
        )
      );
      expect(html).toContain("Tháng 7 / 2025");
      const steps = html.match(/<button\b[^>]*>/g)?.slice(0, 2);
      expect(steps).toHaveLength(2);
      // Focusable while disabled: a plain `disabled` would drop keyboard
      // focus on every step.
      expect(
        steps?.map((button) => button.includes('aria-disabled="true"'))
      ).toEqual([pending, pending]);
      expect(steps?.some((button) => /\sdisabled=""/.test(button))).toBe(false);
    }
  );

  it("offers only the way back to one month over all time", () => {
    const html = renderToStaticMarkup(
      withIntl(
        <PublicMonthStepper
          current="2026-12"
          month={null}
          pending={false}
          onChange={() => {}}
        />
      )
    );
    expect(html).toContain(messages.common.allTime);
    expect(html.match(/<button\b/g)).toHaveLength(1);
    expect(html).toContain(messages.publicReport.onlyThisMonth);
  });
});

describe("PublicRanking", () => {
  const items = (count: number): PurposeTotal[] =>
    Array.from({ length: count }, (_, i) => ({
      id: `p${i}`,
      name: `Purpose ${i}`,
      total: 1_000,
      byFundingSource: [{ id: "s", name: `Source ${i}`, total: 1_000 }],
    }));
  const render = (count: number) =>
    renderToStaticMarkup(
      withIntl(
        <PublicRanking
          items={items(count)}
          total={count * 1_000}
          markOf={() => 0}
        />
      )
    );

  it("shows every split in a short ranking", () => {
    const html = render(6);
    expect(html).not.toContain("<details");
    expect(html).toContain("Source 5");
  });

  it("closes the splits of a long one, each saying whose it is", () => {
    const html = render(7);
    expect(html.match(/<details\b/g)).toHaveLength(7);
    expect(html).not.toMatch(/<details[^>]*\sopen/);
    expect(html.replace(/<[^>]+>/g, "")).toContain("Nguồn tiền, Purpose 6");
  });
});

describe("PublicFilter", () => {
  const render = (value: string | undefined) =>
    renderToStaticMarkup(
      withIntl(
        <PublicFilter
          copy={PURPOSE_COPY}
          options={[{ id: "a", name: "Purpose A", mark: 0 }]}
          value={value}
          onChange={() => {}}
          focusAfterChange={{ current: null }}
        />
      )
    ).replace(/<[^>]+>/g, "");
  const { question, unknown } = messages.dimensions.purpose;

  it("asks its question and shows the answer", () => {
    expect(render(undefined)).toBe(question + messages.common.all);
    expect(render("a")).toBe(question + "Purpose A");
  });

  it("does not pass a value that names nothing off as everything", () => {
    expect(render("gone")).toBe(question + unknown);
  });
});
