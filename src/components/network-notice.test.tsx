import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { NetworkNotice } from "@/components/network-notice";
import type { Trouble } from "@/hooks/use-screen-query";
import messages from "../../messages/vi.json";

const { network } = messages.common;

function render(troubles: Trouble[], saysSlow = false) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="vi" messages={messages}>
      <NetworkNotice
        of={troubles.map((trouble) => ({
          trouble,
          retry: async () => ({ isError: false }),
        }))}
        saysSlow={saysSlow}
      />
    </NextIntlClientProvider>
  );
}

describe("NetworkNotice", () => {
  it("is there but empty while nothing is wrong", () => {
    expect(render([null, null])).toMatch(/^<div role="status"[^>]*><\/div>$/);
  });

  it("says the worst of a screen's queries, once, with a way to ask again", () => {
    const html = render(["failed", "offline", "slow"]);
    expect(html).toContain(network.offline.title);
    expect(html).not.toContain(network.failed.title);
    expect(html.split(network.retry)).toHaveLength(2);
  });

  it("leaves a slow network to the words above the figure, unless told to", () => {
    expect(render(["slow"])).not.toContain(network.slow.title);
    const html = render(["slow"], true);
    expect(html).toContain(network.slow.title);
    expect(html).not.toContain(network.retry);
  });
});
