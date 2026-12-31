import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiNotFoundError, fetchJson } from "@/lib/api";
import {
  isNewVersionAvailable,
  noteServerVersion,
  resetVersionSkew,
  subscribeNewVersion,
} from "@/lib/version-skew";

function respondWith(version: string | null, status = 200) {
  const headers = new Headers();
  if (version !== null) headers.set("X-App-Version", version);
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () => new Response(JSON.stringify({ ok: 1 }), { status, headers })
    )
  );
}

beforeEach(() => {
  resetVersionSkew();
  vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "2.7.1");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("fetchJson version check", () => {
  it("raises no flag when the header equals the built-in version (control)", async () => {
    respondWith("2.7.1");
    await expect(fetchJson("/api/x")).resolves.toEqual({ ok: 1 });
    expect(isNewVersionAvailable()).toBe(false);
  });

  it("raises the flag when the header differs", async () => {
    respondWith("2.8.0");
    await fetchJson("/api/x");
    expect(isNewVersionAvailable()).toBe(true);
  });

  it("raises it on an error response too, and still throws", async () => {
    respondWith("2.8.0", 500);
    await expect(fetchJson("/api/x")).rejects.toThrow("500");
    expect(isNewVersionAvailable()).toBe(true);
  });

  it("tells what does not exist from what failed", async () => {
    respondWith("2.7.1", 404);
    await expect(fetchJson("/api/x")).rejects.toBeInstanceOf(ApiNotFoundError);
    respondWith("2.7.1", 500);
    await expect(fetchJson("/api/x")).rejects.not.toBeInstanceOf(
      ApiNotFoundError
    );
  });

  it("raises nothing when the header is missing", async () => {
    respondWith(null);
    await fetchJson("/api/x");
    expect(isNewVersionAvailable()).toBe(false);
  });
});

describe("noteServerVersion", () => {
  it("never compares against an unknown own version", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "");
    noteServerVersion("9.9.9");
    expect(isNewVersionAvailable()).toBe(false);
  });

  it("notifies subscribers once, and the flag never lowers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeNewVersion(listener);
    noteServerVersion("2.8.0");
    noteServerVersion("2.9.0");
    noteServerVersion("2.7.1");
    expect(listener).toHaveBeenCalledTimes(1);
    expect(isNewVersionAvailable()).toBe(true);
    unsubscribe();
  });
});
