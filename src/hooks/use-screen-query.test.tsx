import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  QueryClient,
  QueryClientProvider,
  queryOptions,
} from "@tanstack/react-query";
import { useScreenQuery } from "./use-screen-query";

const options = queryOptions({
  queryKey: ["figures", "2026-12"] as const,
  queryFn: () => new Promise<number>(() => {}),
  staleTime: 60_000,
});

function read(client: QueryClient) {
  let result: ReturnType<typeof useScreenQuery<number, readonly string[]>>;
  function Screen() {
    result = useScreenQuery<number, readonly string[]>(options as never);
    return null;
  }
  renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <Screen />
    </QueryClientProvider>
  );
  return result!;
}

describe("useScreenQuery", () => {
  it("shows what the cache has as current", () => {
    const client = new QueryClient();
    client.setQueryData(options.queryKey, 100);
    expect(read(client)).toMatchObject({ data: 100, isUpdating: false });
  });

  // The rule of ADR-0009: another screen's figures are not refetched when a
  // save invalidates them, so this is what the owner comes back to.
  it("never shows a figure from before a save as current", async () => {
    const client = new QueryClient();
    client.setQueryData(options.queryKey, 100);
    await client.invalidateQueries({ queryKey: ["figures"] });
    expect(read(client)).toMatchObject({ data: 100, isUpdating: true });
  });

  it("has nothing to show on a first visit", () => {
    expect(read(new QueryClient())).toMatchObject({
      data: undefined,
      isGone: false,
    });
  });
});
