import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ShareLinkList } from "@/features/share-links/share-link-list";
import { messages, withIntl } from "@/test/intl";

vi.mock("@/server/share-links.actions", () => ({}));

const PURPOSES = ["Mục một", "Mục hai"].map((name, mark) => ({
  id: `purpose-${mark}`,
  name,
  createdAt: "2026-01-01 00:00:00",
  mark,
}));
const link = {
  id: "link-1",
  name: null as string | null,
  code: "ma-link-thu",
  enabled: true,
  createdAt: "2026-01-01 00:00:00",
  updatedAt: "2026-01-01 00:00:00",
  purposeIds: ["purpose-1"],
};

const render = (links: (typeof link)[]) =>
  renderToStaticMarkup(
    withIntl(
      <QueryClientProvider client={new QueryClient()}>
        <ShareLinkList links={links} purposes={PURPOSES} />
      </QueryClientProvider>
    )
  );
const words = messages.shareLinks.list;

describe("ShareLinkList", () => {
  it("shows the Purposes a link covers and not the others", () => {
    const html = render([link]);
    expect(html).toContain("Mục hai");
    expect(html).not.toContain("Mục một");
  });

  it("lets the code stand in for a missing name", () => {
    expect(render([link])).toMatch(/<h3[^>]*>ma-link-thu<\/h3>/);
    expect(render([{ ...link, name: "Tên link" }])).toMatch(
      /<h3[^>]*>Tên link<\/h3>/
    );
  });

  it("says in words whether a link is on", () => {
    expect(render([link])).toContain(words.enabled);
    expect(render([{ ...link, enabled: false }])).toContain(words.disabled);
  });

  it("says so when there are none", () => {
    expect(render([])).toContain(words.emptyTitle);
  });
});
