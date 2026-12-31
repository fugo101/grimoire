import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  dehydrate,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { PageFigures } from "./page-figures";

const queryKey = ["figures"];

/** What a page was loaded with, by a server whose clock is an hour ahead. */
function loaded() {
  const server = new QueryClient();
  server.setQueryData(queryKey, "loaded", {
    updatedAt: Date.now() + 3_600_000,
  });
  return dehydrate(server);
}

const mount = (client: QueryClient) =>
  renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <PageFigures state={loaded()}>x</PageFigures>
    </QueryClientProvider>
  );

describe("PageFigures", () => {
  it("fills an empty cache", () => {
    const client = new QueryClient();
    mount(client);
    expect(client.getQueryData(queryKey)).toBe("loaded");
  });

  it("never replaces figures the client has, whatever the clocks say", async () => {
    const client = new QueryClient();
    client.setQueryData(queryKey, "saved since");
    await client.invalidateQueries({ queryKey });
    mount(client);
    expect(client.getQueryData(queryKey)).toBe("saved since");
    expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true);
  });
});
