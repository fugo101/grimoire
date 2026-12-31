import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createToken, SESSION_COOKIE_NAME, sessionTime } from "@/lib/auth";
import { seedTwoDimensions } from "@/test/fixtures";
import { withTempDatabase } from "@/test/temp-db";

/**
 * Every page under `/dashboard` checks the session itself, before it reads: the
 * layout above it does not do so on its behalf (see `requirePageSession`).
 *
 * The pages are found on disk rather than listed, so a new one is held to this
 * without anyone remembering to add it here. Each is run twice: signed out it
 * must redirect and have read nothing, and signed in it must read and render,
 * without which a page that is merely broken would pass the first half.
 */
const { cookieJar, seeded } = vi.hoisted(() => ({
  cookieJar: new Map<string, string>(),
  seeded: [] as unknown[],
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value === undefined ? undefined : { name, value };
    },
  }),
}));

// React's client context is stripped out under the server project's
// "react-server" condition, and nothing under test lives in it.
vi.mock("@tanstack/react-query", () => ({
  queryOptions: <T>(options: T) => options,
  dehydrate: () => ({}),
  HydrationBoundary: () => null,
}));
vi.mock("@/lib/query-client", () => ({
  getQueryClient: () => ({
    setQueryData: (_key: unknown, data: unknown) => seeded.push(data),
  }),
}));
vi.mock("./overview-view", () => ({ OverviewView: () => null }));
vi.mock("./transactions/transactions-view", () => ({
  TransactionsView: () => null,
}));
vi.mock("./manage/purposes/purposes-view", () => ({
  PurposesView: () => null,
}));
vi.mock("./manage/funding-sources/funding-sources-view", () => ({
  FundingSourcesView: () => null,
}));
vi.mock("./manage/links/links-view", () => ({ LinksView: () => null }));

type Page = (props: {
  params: Promise<Record<string, string>>;
  searchParams: Promise<Record<string, string>>;
}) => Promise<unknown>;

const here = import.meta.dirname;
const pages = fs
  .readdirSync(here, { recursive: true, encoding: "utf8" })
  .filter((file) => path.basename(file) === "page.tsx")
  .sort();

async function run(file: string) {
  const { default: page } = (await import(path.join(here, file))) as {
    default: Page;
  };
  return page({
    params: Promise.resolve({}),
    searchParams: Promise.resolve({}),
  });
}

withTempDatabase("page-session-test", seedTwoDimensions);

beforeEach(() => {
  cookieJar.clear();
  seeded.length = 0;
  vi.stubEnv("AUTH_SECRET", "a-test-secret-that-is-long-enough-to-pass");
});

describe("pages under /dashboard", () => {
  it("are found", () => {
    expect(pages).toContain("page.tsx");
    expect(pages).toContain(path.join("manage", "links", "page.tsx"));
  });

  it.each(pages)("%s reads nothing without a session", async (file) => {
    await expect(run(file)).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT;.*;\/login;/),
    });
    expect(seeded).toEqual([]);
  });

  it.each(pages)("%s refuses a session it cannot verify", async (file) => {
    cookieJar.set(SESSION_COOKIE_NAME, "not-a-token");
    await expect(run(file)).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT;.*;\/login;/),
    });
    expect(seeded).toEqual([]);
  });

  it.each(pages)("%s reads and renders for the admin", async (file) => {
    const now = sessionTime();
    cookieJar.set(SESSION_COOKIE_NAME, await createToken(now, now));
    await expect(run(file)).resolves.toBeTruthy();
    expect(seeded.length).toBeGreaterThan(0);
  });
});
