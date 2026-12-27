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

/** Each control's accessible name, beside the words a reader sees on it. */
const controls = (html: string) =>
  Array.from(
    html.matchAll(/<(button|a)\b([^>]*)>(.*?)<\/\1>/g),
    ([, , attributes, inner]) => ({
      name: /aria-label="([^"]*)"/.exec(attributes)?.[1] ?? "",
      visible: inner.replace(/<[^>]+>/g, "").trim(),
    })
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
    const found = controls(render([{ ...link, name: "Tên link" }]));
    // Menu, switch, copy, open.
    expect(found).toHaveLength(4);
    for (const { name, visible } of found) {
      expect(name).toContain("Tên link");
      expect(name.startsWith(visible)).toBe(true);
    }
    expect(found.map((control) => control.visible)).toEqual([
      "",
      words.enabled,
      words.copy,
      words.openShort,
    ]);
  });

  it("says so when there are none", () => {
    expect(render([])).toContain(words.emptyTitle);
  });
});
