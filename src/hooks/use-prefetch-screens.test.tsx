import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { overviewQueryOptions } from "@/lib/query-options";
import type { OverviewData } from "@/lib/types";
import { prefetchScreens } from "./use-prefetch-screens";

/** Every path asked for, by a client whose figures are fresh for a minute. */
function open(prepare?: (client: QueryClient) => void) {
  const asked: string[] = [];
  vi.stubGlobal("fetch", (url: string | URL | Request) => {
    asked.push(String(url instanceof Request ? url.url : url));
    return Promise.resolve(Response.json([]));
  });
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000, retry: false } },
  });
  prepare?.(client);
  prefetchScreens(client, "2026-12");
  return asked.map((url) => url.replace(/^.*\/api\//, "").split("?")[0]);
}

describe("prefetchScreens", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("asks for what each tab opens with", () => {
    expect(open().sort()).toEqual([
      "overview",
      "share-links",
      "transactions",
      "transactions/first-month",
    ]);
  });

  it("does not ask again for what the page was loaded with", () => {
    const asked = open((client) =>
      client.setQueryData(
        overviewQueryOptions("2026-12").queryKey,
        {} as OverviewData
      )
    );
    expect(asked).not.toContain("overview");
    expect(asked).toHaveLength(3);
  });
});
