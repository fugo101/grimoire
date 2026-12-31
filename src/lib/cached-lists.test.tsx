import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { dropFromCache, mergeInCache, putInCache } from "./cached-lists";
import { markOutdated } from "./mark-outdated";

const rows = (...ids: string[]) => ids.map((id) => ({ id, name: `old ${id}` }));

describe("a list the server has just changed", () => {
  it("loses the row in every list under the key, and nothing else", async () => {
    const client = new QueryClient();
    client.setQueryData(["transactions", {}], rows("a", "b"));
    client.setQueryData(["transactions", { purpose: "x" }], rows("b"));
    client.setQueryData(["transactions", "firstMonth"], "2026-01");
    client.setQueryData(["overview", "2026-12"], rows("b"));
    await dropFromCache(client, "transactions", "b");
    expect(client.getQueryData(["transactions", {}])).toEqual(rows("a"));
    expect(client.getQueryData(["transactions", { purpose: "x" }])).toEqual([]);
    expect(client.getQueryData(["transactions", "firstMonth"])).toBe("2026-01");
    expect(client.getQueryData(["overview", "2026-12"])).toEqual(rows("b"));
  });

  it("puts a stored row in the place of the old, or first", async () => {
    const client = new QueryClient();
    client.setQueryData(["shareLinks"], rows("a", "b"));
    await putInCache(client, "shareLinks", { id: "b", name: "new" });
    await putInCache(client, "shareLinks", { id: "c", name: "new" });
    expect(client.getQueryData(["shareLinks"])).toEqual([
      { id: "c", name: "new" },
      { id: "a", name: "old a" },
      { id: "b", name: "new" },
    ]);
  });

  it("changes an edited row where it is, and adds it nowhere", async () => {
    const client = new QueryClient();
    client.setQueryData(["transactions", {}], rows("a", "b"));
    client.setQueryData(["transactions", { purpose: "x" }], rows("a"));
    await mergeInCache(client, "transactions", {
      id: "b",
      note: "new",
    });
    expect(client.getQueryData(["transactions", {}])).toEqual([
      { id: "a", name: "old a" },
      { id: "b", name: "old b", note: "new" },
    ]);
    expect(client.getQueryData(["transactions", { purpose: "x" }])).toEqual(
      rows("a")
    );
  });

  // `cancelQueries` puts a query back to what it was before its read began.
  it("is not undone when a read on its way is given up", async () => {
    const client = new QueryClient();
    client.setQueryData(["shareLinks"], rows("a", "b"));
    void client
      .fetchQuery({
        queryKey: ["shareLinks"],
        queryFn: () => new Promise(() => {}),
        staleTime: 0,
      })
      .catch(() => {});
    await dropFromCache(client, "shareLinks", "b");
    await markOutdated(client, "shareLinks");
    expect(client.getQueryData(["shareLinks"])).toEqual(rows("a"));
    expect(client.getQueryState(["shareLinks"])?.isInvalidated).toBe(true);
  });
});
