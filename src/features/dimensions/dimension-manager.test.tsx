import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DimensionManager } from "@/features/dimensions/dimension-manager";
import {
  FUNDING_SOURCE_COPY,
  PURPOSE_COPY,
  type DimensionCopy,
} from "@/features/dimensions/dimension-copy";
import { purposeSchema } from "@/lib/schemas";
import { messages, withIntl } from "@/test/intl";

const action = async () => ({ success: true });
const entries = [{ id: "entry-1", name: "Mục một" }];

const render = (copy: DimensionCopy, list = entries) =>
  renderToStaticMarkup(
    withIntl(
      <QueryClientProvider client={new QueryClient()}>
        <DimensionManager
          entries={list}
          copy={copy}
          schema={purposeSchema}
          create={action}
          update={action}
          remove={action}
        />
      </QueryClientProvider>
    )
  );

describe("DimensionManager", () => {
  it("puts the create form before the list, as a phone shows them", () => {
    const html = render(PURPOSE_COPY);
    expect(html.indexOf("<form")).toBeGreaterThan(-1);
    expect(html.indexOf("<form")).toBeLessThan(html.indexOf("Mục một"));
  });

  it("marks a Purpose and never a Funding Source", () => {
    expect(render(PURPOSE_COPY)).toContain("data-mark");
    expect(render(FUNDING_SOURCE_COPY)).not.toContain("data-mark");
  });

  it("names each line's buttons by the entry", () => {
    const html = render(PURPOSE_COPY);
    expect(html).toContain(`aria-label="Sửa Mục một"`);
    expect(html).toContain(`aria-label="Xoá Mục một"`);
  });

  it("says so when there is nothing yet", () => {
    expect(render(PURPOSE_COPY, [])).toContain(
      messages.dimensions.purpose.emptyTitle
    );
  });
});
