import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PublicMonthStepper } from "./public-month-stepper";
import { PublicTotalCard } from "./public-total-card";
import { PublicTransactionList } from "./public-transaction-list";
import type { TransactionTableRow } from "@/lib/types";
import { withIntl } from "@/test/intl";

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
    withIntl(<PublicTransactionList transactions={transactions(count)} />)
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

  it("offers to show more when just one transaction remains", () => {
    const html = renderList(51);
    expect(html.match(/<li\b/g)).toHaveLength(50);
    expect(html).toMatch(/<button\b[^>]*>Xem thêm<\/button>/);
  });
});

describe("PublicTotalCard", () => {
  it("shows the full amount and count for all 120 transactions", () => {
    const rows = transactions(120);
    const html = renderToStaticMarkup(
      withIntl(
        <PublicTotalCard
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
            month="2025-07"
            pending={pending}
            onChange={() => {}}
          />
        )
      );
      expect(html).toContain("Tháng 7 / 2025");
      const steps = html.match(/<button\b[^>]*>/g)?.slice(0, 2);
      expect(steps).toHaveLength(2);
      // aria-disabled, not disabled: a disabled button would drop keyboard
      // focus on every step.
      expect(
        steps?.map((button) => button.includes(`aria-disabled="${pending}"`))
      ).toEqual([true, true]);
      expect(steps?.some((button) => /\sdisabled=""/.test(button))).toBe(false);
    }
  );
});
