import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createToken, SESSION_COOKIE_NAME, sessionTime } from "@/lib/auth";
import { closeDatabase } from "@/lib/db";
import { seedTwoDimensions } from "@/test/fixtures";
import { withTempDatabase } from "@/test/temp-db";

/**
 * Every page under `/dashboard` checks the session itself, before it reads: the
 * layout above it does not do so on its behalf (see `requirePageSession`). The
 * layout is held to the same, for what it reads.
 *
 * The pages are found on disk rather than listed, so a new one is held to this
 * without anyone remembering to add it here. Each is run signed out, where it
 * must redirect without having opened the database, and signed in, where it
 * must open it and render: without that half, a page that is merely broken
 * would pass.
 */
const { cookieJar, requestHeaders } = vi.hoisted(() => ({
  cookieJar: new Map<string, string>(),
  requestHeaders: new Headers(),
}));

vi.mock("next/headers", () => ({
  headers: async () => requestHeaders,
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
vi.mock("@/components/page-figures", () => ({ PageFigures: () => null }));
vi.mock("@/lib/query-client", () => ({
  getQueryClient: () => ({
    setQueryData: () => {},
  }),
}));
vi.mock("./dashboard-shell", () => ({ DashboardShell: () => null }));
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

type Segment = (props: {
  children: null;
  params: Promise<Record<string, string>>;
  searchParams: Promise<Record<string, string>>;
}) => Promise<unknown>;

const here = import.meta.dirname;
const pages = fs
  .readdirSync(here, { recursive: true, encoding: "utf8" })
  .filter((file) => path.basename(file) === "page.tsx")
  .sort();
const segments = ["layout.tsx", ...pages];

/** Runs one with no connection open, so that opening one is what shows. */
async function run(file: string) {
  const { default: segment } = (await import(path.join(here, file))) as {
    default: Segment;
  };
  closeDatabase();
  return segment({
    children: null,
    params: Promise.resolve({}),
    searchParams: Promise.resolve({}),
  });
}

const databaseIsOpen = () =>
  (globalThis as { __grimoireSqlite?: unknown }).__grimoireSqlite !== undefined;

const toLogin = {
  digest: expect.stringMatching(/^NEXT_REDIRECT;.*;\/login;/),
};

withTempDatabase("page-session-test", seedTwoDimensions);

beforeEach(() => {
  cookieJar.clear();
  requestHeaders.set("sec-fetch-dest", "document");
  vi.stubEnv("AUTH_SECRET", "a-test-secret-that-is-long-enough-to-pass");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("what is under /dashboard", () => {
  it("is found", () => {
    expect(pages).toContain("page.tsx");
    expect(pages).toContain(path.join("manage", "links", "page.tsx"));
  });

  it.each(segments)("%s reads nothing without a session", async (file) => {
    await expect(run(file)).rejects.toMatchObject(toLogin);
    expect(databaseIsOpen()).toBe(false);
  });

  it.each(segments)("%s refuses a session it cannot verify", async (file) => {
    cookieJar.set(SESSION_COOKIE_NAME, "not-a-token");
    await expect(run(file)).rejects.toMatchObject(toLogin);
    expect(databaseIsOpen()).toBe(false);
  });

  it.each(segments)("%s reads and renders for the admin", async (file) => {
    const now = sessionTime();
    cookieJar.set(SESSION_COOKIE_NAME, await createToken(now, now));
    await expect(run(file)).resolves.toBeTruthy();
    expect(databaseIsOpen()).toBe(true);
  });

  // What the router fetches is kept, and figures in it would go out of date.
  it.each(
    pages.flatMap((file) => [
      [file, "empty"],
      [file, null],
    ])
  )("%s sends no figures along for sec-fetch-dest %s", async (file, dest) => {
    const now = sessionTime();
    cookieJar.set(SESSION_COOKIE_NAME, await createToken(now, now));
    if (dest) requestHeaders.set("sec-fetch-dest", dest);
    else requestHeaders.delete("sec-fetch-dest");
    await expect(run(file!)).resolves.toBeTruthy();
    expect(databaseIsOpen()).toBe(false);
  });
});
