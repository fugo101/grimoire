import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  firstMonthQueryOptions,
  overviewQueryOptions,
  purposesQueryOptions,
  shareLinksQueryOptions,
  transactionsQueryOptions,
} from "@/lib/query-options";
import type { OverviewData } from "@/lib/types";
import { messages, withIntl } from "@/test/intl";
import { LinksView } from "./manage/links/links-view";
import { PurposesView } from "./manage/purposes/purposes-view";
import { OverviewView } from "./overview-view";
import { TransactionsView } from "./transactions/transactions-view";

vi.mock("@/server/purposes.actions", () => ({
  createPurpose: vi.fn(),
  updatePurpose: vi.fn(),
  deletePurpose: vi.fn(),
}));
vi.mock("@/server/share-links.actions", () => ({}));
vi.mock("@/server/transactions.actions", () => ({}));
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useSearchParams: () => new URLSearchParams("month=2026-03"),
}));

const purposes = ["a", "b", "c"].map((id) => ({
  id,
  name: `Purpose ${id}`,
  createdAt: "2026-01-01 00:00:00",
}));

function render(
  view: React.ReactNode,
  fill: (client: QueryClient) => void = () => {}
) {
  const client = new QueryClient();
  client.setQueryData(purposesQueryOptions().queryKey, purposes);
  fill(client);
  const html = renderToStaticMarkup(
    withIntl(<QueryClientProvider client={client}>{view}</QueryClientProvider>)
  );
  return {
    html,
    text: html.replace(/<[^>]+>/g, " "),
    bars: html.match(/data-slot="skeleton"/g)?.length ?? 0,
    says: html.includes(messages.common.loadingData),
  };
}

const overview: OverviewData = {
  month: "2026-03",
  total: 0,
  previousTotal: 0,
  count: 0,
  lastDay: null,
  byPurpose: [],
  monthlySeries: [],
} as OverviewData;

/** Each screen without its figures, and the same one with (empty) ones. */
const SCREENS: [
  string,
  React.ReactNode,
  headings: string[],
  fill: (client: QueryClient) => void,
][] = [
  [
    "Tổng quan",
    <OverviewView key="overview" />,
    [messages.overview.breakdown.title, messages.overview.trend.title],
    (client) =>
      client.setQueryData(overviewQueryOptions("2026-03").queryKey, overview),
  ],
  [
    "Giao dịch",
    <TransactionsView key="transactions" />,
    [messages.transactions.title, messages.transactions.chart.shortTitle],
    (client) => {
      client.setQueryData(transactionsQueryOptions({}).queryKey, []);
      client.setQueryData(firstMonthQueryOptions().queryKey, null);
    },
  ],
  [
    "Link",
    <LinksView key="links" />,
    [messages.shareLinks.allLinks],
    (client) => client.setQueryData(shareLinksQueryOptions().queryKey, []),
  ],
];

describe.each(SCREENS)(
  "%s, before its figures",
  (_name, view, headings, fill) => {
    it("stands in its shape, with real headings and still bars", () => {
      const { html, text, bars, says } = render(view);
      for (const heading of headings) expect(text).toContain(heading);
      expect(bars).toBeGreaterThan(3);
      expect(says).toBe(true);
      expect(html).not.toMatch(/animate-(pulse|spin)/);
    });

    it("never shows an amount or that there is nothing", () => {
      const { text } = render(view);
      expect(text).not.toContain("₫");
      expect(text).not.toContain(messages.transactions.emptyTitle);
      expect(text).not.toContain(messages.shareLinks.list.emptyTitle);
      expect(text).not.toContain(messages.overview.empty);
    });

    it("has no bar left once they are there", () => {
      const { bars, says } = render(view, fill);
      expect(bars).toBe(0);
      expect(says).toBe(false);
    });
  }
);

describe("Tổng quan, before its figures", () => {
  it("names the month asked for and the five before it", () => {
    const { text } = render(<OverviewView />);
    for (const month of ["10/2025", "11/2025", "12/2025", "01/2026", "03/2026"])
      expect(text).toContain(month);
  });
});

describe("a dimension's screen, before its list", () => {
  it("has the line to add one, and bars for the list", () => {
    const waiting = render(<PurposesView />, (client) => client.clear());
    expect(waiting.html).toContain("<input");
    expect(waiting.bars).toBeGreaterThan(3);
    expect(render(<PurposesView />).bars).toBe(0);
  });
});
