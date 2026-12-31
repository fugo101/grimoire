import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createToken, SESSION_COOKIE_NAME, sessionTime } from "@/lib/auth";
import { closeDatabase } from "@/lib/db";
import { seedTwoDimensions } from "@/test/fixtures";
import { withTempDatabase } from "@/test/temp-db";

/**
 * Every Route Handler refuses a caller without a session before it reads
 * anything, except the ones that are public on purpose. They are found on disk,
 * so a new one is private until it is named here, which is a decision (see
 * "Auth" in CLAUDE.md).
 */
const PUBLIC = ["health", "mcp", "public-report"];

const { cookieJar } = vi.hoisted(() => ({
  cookieJar: new Map<string, string>(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value === undefined ? undefined : { name, value };
    },
  }),
}));

const here = import.meta.dirname;
const routes = fs
  .readdirSync(here, { recursive: true, encoding: "utf8" })
  .filter((file) => path.basename(file) === "route.ts")
  .map((file) => path.dirname(file))
  .sort();
const privateRoutes = routes.filter((route) => !PUBLIC.includes(route));

/** Runs one with no connection open, so that opening one is what shows. */
async function get(route: string): Promise<Response> {
  const { GET } = (await import(path.join(here, route, "route.ts"))) as {
    GET: (request: Request) => Promise<Response>;
  };
  closeDatabase();
  // The month is the one parameter a route insists on.
  return GET(new Request(`https://grimoire.test/api/${route}?month=2026-02`));
}

const databaseIsOpen = () =>
  (globalThis as { __grimoireSqlite?: unknown }).__grimoireSqlite !== undefined;

withTempDatabase("api-session-test", seedTwoDimensions);

beforeEach(() => {
  cookieJar.clear();
  vi.stubEnv("AUTH_SECRET", "a-test-secret-that-is-long-enough-to-pass");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("private Route Handlers", () => {
  it("are found, and the public ones exist", () => {
    expect(routes).toEqual(expect.arrayContaining(PUBLIC));
    expect(privateRoutes).toContain("share-links");
  });

  it("only read", async () => {
    for (const route of privateRoutes) {
      const handlers = await import(path.join(here, route, "route.ts"));
      expect(Object.keys(handlers)).toEqual(["GET"]);
    }
  });

  it.each(privateRoutes)(
    "%s reads nothing without a session",
    async (route) => {
      expect((await get(route)).status).toBe(401);
      expect(databaseIsOpen()).toBe(false);
    }
  );

  it.each(privateRoutes)("%s answers the admin", async (route) => {
    const now = sessionTime();
    cookieJar.set(SESSION_COOKIE_NAME, await createToken(now, now));
    expect((await get(route)).status).toBe(200);
    expect(databaseIsOpen()).toBe(true);
  });
});
