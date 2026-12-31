import { describe, expect, it } from "vitest";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { prefetchFigures } from "./prefetch-figures";

const queryKey = ["figures"];
const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });
const fails = () => Promise.reject(new Error("offline"));

describe("prefetchFigures", () => {
  it("keeps what it fetched", async () => {
    const queryClient = client();
    await prefetchFigures(queryClient, { queryKey, queryFn: async () => 1 });
    expect(queryClient.getQueryData(queryKey)).toBe(1);
  });

  it("leaves no failure behind for the visit to find", async () => {
    const queryClient = client();
    await prefetchFigures(queryClient, { queryKey, queryFn: fails });
    expect(queryClient.getQueryState(queryKey)).toBeUndefined();
  });

  it("keeps the figures there were when asking again fails", async () => {
    const queryClient = client();
    queryClient.setQueryData(queryKey, 1);
    await queryClient.invalidateQueries({ queryKey });
    await prefetchFigures(queryClient, { queryKey, queryFn: fails });
    expect(queryClient.getQueryData(queryKey)).toBe(1);
  });

  it("leaves a failure to the screen that is looking at it", async () => {
    const queryClient = client();
    const stop = new QueryObserver(queryClient, {
      queryKey,
      queryFn: fails,
    }).subscribe(() => {});
    await prefetchFigures(queryClient, { queryKey, queryFn: fails });
    expect(queryClient.getQueryState(queryKey)?.status).toBe("error");
    stop();
  });
});
