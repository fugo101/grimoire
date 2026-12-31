import { describe, expect, it } from "vitest";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { markOutdated } from "./mark-outdated";

/** A server whose first answer is read now and arrives when told to. */
function slowServer() {
  let stored = "before";
  let release = () => {};
  let calls = 0;
  return {
    save: () => (stored = "after"),
    arrive: async () => {
      release();
      await new Promise((resolve) => setTimeout(resolve, 5));
    },
    read: () => {
      const read = stored;
      if (calls++ > 0) return Promise.resolve(read);
      return new Promise<string>((resolve) => {
        release = () => resolve(read);
      });
    },
  };
}

const queryKey = ["figures", "2026-12"];
const mark = (client: QueryClient) => markOutdated(client, "figures");

describe("markOutdated, with a read from before the save on its way", () => {
  it("leaves nothing of it in a query nobody is looking at", async () => {
    const client = new QueryClient();
    const server = slowServer();
    void client.prefetchQuery({ queryKey, queryFn: server.read });
    server.save();
    await mark(client);
    await server.arrive();
    expect(client.getQueryData(queryKey)).toBeUndefined();
  });

  it("keeps the mark on figures that were already there", async () => {
    const client = new QueryClient();
    const server = slowServer();
    client.setQueryData(queryKey, "before");
    void client.prefetchQuery({ queryKey, queryFn: server.read, staleTime: 0 });
    server.save();
    await mark(client);
    await server.arrive();
    expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true);
  });

  it("asks again for a screen still waiting for its first answer", async () => {
    const client = new QueryClient();
    const server = slowServer();
    const observer = new QueryObserver(client, {
      queryKey,
      queryFn: server.read,
    });
    const stop = observer.subscribe(() => {});
    server.save();
    await mark(client);
    await server.arrive();
    expect(client.getQueryData(queryKey)).toBe("after");
    stop();
  });
});

describe("markOutdated, for a sheet waiting to close", () => {
  it("is done once the figures are marked, however long the new ones take", async () => {
    const client = new QueryClient();
    client.setQueryData(queryKey, "before");
    const stop = new QueryObserver(client, {
      queryKey,
      queryFn: () => new Promise<string>(() => {}),
      staleTime: Infinity,
    }).subscribe(() => {});
    await mark(client);
    expect(client.getQueryState(queryKey)).toMatchObject({
      isInvalidated: true,
      fetchStatus: "fetching",
      data: "before",
    });
    stop();
  });
});
