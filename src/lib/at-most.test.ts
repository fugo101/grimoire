import { describe, expect, it } from "vitest";
import { atMost } from "@/lib/at-most";

describe("atMost", () => {
  it("does not wait for work that never ends", async () => {
    await expect(atMost(new Promise(() => {}), 5)).resolves.toBeUndefined();
  });

  it("waits for work that does, and passes its failure on", async () => {
    await expect(atMost(Promise.resolve("done"), 1000)).resolves.toBe("done");
    await expect(atMost(Promise.reject(new Error("no")), 1000)).rejects.toThrow(
      "no"
    );
  });
});
