import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PublicFilter } from "./public-filter";
import { PublicRanking } from "./public-ranking";
import { PublicSummary } from "./public-summary";
import { PublicTransactionList } from "./public-transaction-list";
import { PURPOSE_COPY } from "@/features/dimensions/dimension-copy";
import type { PurposeTotal, TransactionTableRow } from "@/lib/types";
import { messages, withIntl } from "@/test/intl";

const text = (html: string) => html.replace(/<[^>]+>/g, "");

function transactions(
  count: number,
  date: (index: number) => string = () => "2025-07-01T08:00"
): TransactionTableRow[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `transaction-${index}`,
    amount: 10_000,
    note: `Fake expense ${index}`,
    date: date(index),
    purposeId: "purpose",
    purposeName: "Sample purpose",
    fundingSourceId: "funding-source",
    fundingSourceName: "Sample funding source",
    createdAt: "2025-07-01T08:00",
  }));
}

const renderList = (rows: TransactionTableRow[]) =>
  renderToStaticMarkup(withIntl(<PublicTransactionList transactions={rows} />));

describe("PublicTransactionList", () => {
  it("shows 50 of 120 transactions and says how many are left", () => {
    const html = renderList(transactions(120));
    expect(html.match(/<li\b/g)).toHaveLength(50);
    expect(text(html)).toContain("Xem thêm (còn 70 khoản chi)");
  });

  it("offers nothing more once all are shown", () => {
    const html = renderList(transactions(50));
    expect(html.match(/<li\b/g)).toHaveLength(50);
    expect(html).not.toContain('role="button"');
  });

  it("heads each day once, with its whole date", () => {
    const html = renderList(
      transactions(3, (i) =>
        i < 2 ? `2025-07-02T0${9 - i}:00` : "2025-07-01T08:00"
      )
    );
    const headings = [...html.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)];
    expect(headings.map((match) => match[1])).toEqual([
      "02/07/2025",
      "01/07/2025",
    ]);
    // Plain until the page is scrolled: glass here would not be measured yet.
    expect(
      html.match(/<div class="[^"]*sticky[^"]*bg-card"><h3/g)
    ).toHaveLength(2);
    expect(html).not.toContain("liqui-glass");
    expect(html.match(/<li\b/g)).toHaveLength(3);
  });

  it("names both answers to a screen reader only", () => {
    const html = renderList(transactions(1));
    for (const { plural } of Object.values(messages.dimensions)) {
      expect(html).toMatch(new RegExp(`<span class="sr-only">${plural}:`));
    }
  });
});

describe("when a payment was entered", () => {
  const entered = (createdAt: string) =>
    text(renderList([{ ...transactions(1)[0], createdAt }]));

  it("gives the time alone on the day of the payment", () => {
    expect(entered("2025-07-01 02:05:00")).toContain("Nhập lúc 09:05");
    expect(entered("2025-07-01 02:05:00")).not.toContain("ngày");
  });

  it("adds the day when it was another one", () => {
    expect(entered("2025-07-02 14:40:00")).toContain(
      "Nhập lúc 21:40 ngày 02/07/2025"
    );
  });
});

describe("PublicSummary", () => {
  const render = (
    props: Partial<React.ComponentProps<typeof PublicSummary>> = {}
  ) =>
    renderToStaticMarkup(
      withIntl(
        <PublicSummary
          shown={{ fromMonth: "2026-12", toMonth: "2026-12" }}
          dataMonth="2026-12"
          lastMonth="2026-12"
          today="2026-12-27"
          isUpdating={false}
          total={1_200_000}
          previousTotal={null}
          count={120}
          lastDay="2026-12-27"
          purpose={undefined}
          fundingSource={undefined}
          hrefFor={(month) => `?m=${month ?? "all"}`}
          onClear={() => {}}
          {...props}
        />
      )
    );
  const steps = (html: string) =>
    html.match(/<a [^>]*href="\?m=[^"]*".*?<\/a>/g) ?? [];

  it("states the month, the total so far and the way to the payments", () => {
    const html = render();
    expect(text(html)).toContain("Tháng 12 / 2026");
    expect(text(html)).toContain("Tổng chi đến 27/12");
    expect(text(html)).toContain("1.200.000\u00a0₫");
    expect(text(html.match(/<a [^>]*href="#khoan-chi".*?<\/a>/)![0])).toContain(
      "120 khoản chi"
    );
  });

  it('does not say "up to today" over a payment entered for later', () => {
    expect(text(render({ lastDay: "2026-12-30" }))).not.toContain("27/12");
  });

  it("steps by links, which work before the script is there", () => {
    const html = render({
      shown: { fromMonth: "2025-07", toMonth: "2025-07" },
    });
    expect(steps(html).map((step) => step.match(/href="([^"]*)"/)![1])).toEqual(
      ["?m=2025-06", "?m=2025-08", "?m=all"]
    );
    expect(html).not.toContain('aria-disabled="true"');
  });

  it("has no step past the current month, nor an arrow for one", () => {
    const [previous, next] = steps(render());
    expect(previous).toContain("<svg");
    expect(next).toContain('aria-disabled="true"');
    expect(next).toContain('href="?m=2026-12"');
    expect(next).not.toContain("<svg");
  });

  it("goes back from all time to the month it says", () => {
    const html = render({
      shown: {},
      dataMonth: null,
      lastMonth: "2026-11",
    });
    expect(text(html)).toContain(messages.common.allTime);
    expect(steps(html).map(text)).toEqual(["Chỉ xem tháng 11/2026"]);
  });

  it.each([
    [{ fromMonth: "2026-01", toMonth: "2026-03" }, "01/2026 – 03/2026"],
    [{ fromMonth: "2026-01" }, "Từ 01/2026"],
    [{ toMonth: "2026-03" }, "Đến 03/2026"],
  ])("heads a range %o as %s, not as all time", (shown, heading) => {
    const html = render({ shown, dataMonth: null });
    expect(text(html)).toContain(heading);
    expect(text(html)).not.toContain(messages.common.allTime);
  });

  it("says what the total is filtered by and offers to clear it", () => {
    const html = render({
      purpose: { id: "a", name: "Purpose A" },
      fundingSource: "Pot B",
    });
    expect(text(html)).toContain("Mục đích chi · Purpose A");
    expect(text(html)).toContain("Nguồn tiền · Pot B");
    expect(text(html)).toContain("Tổng chi theo bộ lọc đến 27/12");
    expect(text(html)).toContain(messages.publicReport.filter.clear);
  });

  it("steps the figure down once more from eleven digits", () => {
    expect(render({ total: 99_999_999_999 })).toContain("9cqi");
    expect(render({ total: 999_999_999 })).not.toContain(",9cqi)");
  });

  it("tells an empty month from a filter that matches nothing", () => {
    const empty = text(render({ count: 0, total: 0 }));
    expect(empty).toContain(messages.publicReport.empty);
    expect(empty).not.toContain("khoản chi ↓");
    expect(
      text(render({ count: 0, total: 0, fundingSource: "Pot B" }))
    ).toContain(messages.publicReport.noMatch);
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
      withIntl(<PublicRanking items={items(count)} total={count * 1_000} />)
    );

  it("shows every split in a short ranking", () => {
    const html = render(6);
    expect(html).not.toContain("aria-expanded");
    expect(html).toContain("Source 5");
  });

  it("closes the splits of a long one, each button saying whose it is", () => {
    const html = render(7);
    expect(
      html.match(
        /role="button"[^>]*aria-expanded="false"|aria-expanded="false"[^>]*role="button"/g
      )
    ).toHaveLength(7);
    expect(html).toContain('aria-label="Nguồn tiền, Purpose 6"');
    expect(html.match(/hidden print:block/g)).toHaveLength(7);
  });

  it("measures each bar against the whole total", () => {
    expect(render(4).match(/width:25%/g)).toHaveLength(4);
  });

  it("writes shares to a decimal only in a long ranking", () => {
    expect(text(render(6))).toContain("17%");
    expect(text(render(7))).toContain("14,3%");
  });
});

describe("PublicFilter", () => {
  const render = (value: string | undefined) =>
    text(
      renderToStaticMarkup(
        withIntl(
          <PublicFilter
            copy={PURPOSE_COPY}
            options={[{ id: "a", name: "Purpose A" }]}
            marked
            value={value}
            onChange={() => {}}
            focusAfterChange={{ current: null }}
          />
        )
      )
    );
  const { question, unknown } = messages.dimensions.purpose;

  it("asks its question and shows the answer", () => {
    expect(render(undefined)).toBe(question + messages.common.all);
    expect(render("a")).toBe(question + "Purpose A");
  });

  it("does not pass a value that names nothing off as everything", () => {
    expect(render("gone")).toBe(question + unknown);
  });
});
