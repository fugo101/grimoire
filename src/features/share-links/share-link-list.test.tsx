import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ShareLinkList } from "@/features/share-links/share-link-list";
import { messages, withIntl } from "@/test/intl";

vi.mock("@/server/share-links.actions", () => ({}));

const PURPOSES = ["Mục một", "Mục hai"].map((name, index) => ({
  id: `purpose-${index}`,
  name,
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

/** Each control's accessible name, whatever element it is. */
const controls = (html: string) =>
  Array.from(
    html.matchAll(/<\w+\b[^>]*(?:role="(?:button|switch)"|href=)[^>]*>/g),
    ([tag]) => /aria-label="([^"]*)"/.exec(tag)?.[1] ?? ""
  );

describe("ShareLinkList", () => {
  it("shows the Purposes a link covers, marked, and not the others", () => {
    const html = render([link]);
    expect(html).toContain("Mục hai");
    expect(html).not.toContain("Mục một");
    expect(html.match(/data-mark/g)).toHaveLength(1);
  });

  it("lets the code stand in for a missing name", () => {
    expect(render([link])).toMatch(/<h3[^>]*>ma-link-thu<\/h3>/);
    expect(render([{ ...link, name: "Tên link" }])).toMatch(
      /<h3[^>]*>Tên link<\/h3>/
    );
  });

  it("says in words whether a link is on, on a switch that says it too", () => {
    const on = render([link]);
    expect(on).toMatch(/role="switch"[^>]*aria-checked="true"/);
    expect(on).toContain(words.enabled);
    const off = render([{ ...link, enabled: false }]);
    expect(off).toMatch(/role="switch"[^>]*aria-checked="false"/);
    expect(off).toContain(words.disabled);
  });

  it("names every control by its link, starting with the words on it", () => {
    const html = render([{ ...link, name: "Tên link" }]);
    const names = controls(html);
    const visible = ["", words.enabled, words.copy, words.openShort];
    const text = html.replace(/<[^>]+>/g, " ");
    expect(names).toHaveLength(visible.length);
    visible.forEach((word, index) => {
      expect(names[index]).toContain("Tên link");
      expect(names[index].startsWith(word)).toBe(true);
      expect(text).toContain(word);
    });
  });

  it("says so when there are none", () => {
    expect(render([])).toContain(words.emptyTitle);
  });
});
