import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { config, proxy } from "@/proxy";

/**
 * The CSP is a string assembled at request time, so the only way to assert on
 * it is to run a request through `proxy()` and read the header back — which is
 * also the only thing a browser ever sees.
 *
 * `NODE_ENV` is read inside `proxy()` rather than captured at module load, so
 * stubbing it per test is enough; no module reset is needed.
 */
async function cspFor(mode: "development" | "production"): Promise<string> {
  vi.stubEnv("NODE_ENV", mode);
  const response = await proxy(new NextRequest("http://localhost:3000/login"));
  return response.headers.get("Content-Security-Policy") ?? "";
}

function directives(csp: string): string[] {
  return csp.split(";").map((d) => d.trim());
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the Content-Security-Policy the proxy attaches", () => {
  /**
   * The whole point of the split, and the control that stops the dev
   * assertion below from being satisfied by a CSP that lost the directive
   * everywhere. Production is served over HTTPS through Cloudflare
   * (docs/adr/0001-cloudflare-tunnel-ingress.md), where upgrading is exactly
   * what should happen.
   */
  it("keeps upgrade-insecure-requests in production", async () => {
    expect(directives(await cspFor("production"))).toContain(
      "upgrade-insecure-requests"
    );
  });

  /**
   * `next dev` serves plain HTTP. The directive rewrites every subresource and
   * form action to https://, which nothing local is listening for — so the
   * stylesheet and every JS chunk fail, the page never hydrates, and the login
   * form falls back to a native submit that `form-action 'self'` then blocks.
   *
   * `localhost` hides this: browsers treat it as a potentially-trustworthy
   * origin and skip the upgrade. It only bites over a LAN address, which is
   * exactly how the app has to be reached to test it on a real phone.
   */
  it("drops upgrade-insecure-requests in development", async () => {
    expect(directives(await cspFor("development"))).not.toContain(
      "upgrade-insecure-requests"
    );
  });

  /**
   * The control that makes the negative above mean "one directive was
   * removed" rather than "the CSP fell apart": everything that is not about
   * transport upgrading has to survive in dev, unchanged.
   */
  it("leaves the rest of the policy intact in development", async () => {
    const dev = directives(await cspFor("development"));

    expect(dev).toContain("default-src 'self'");
    expect(dev).toContain("style-src 'self' 'unsafe-inline'");
    expect(dev).toContain("img-src 'self' blob: data:");
    expect(dev).toContain("font-src 'self'");
    expect(dev).toContain("object-src 'none'");
    expect(dev).toContain("base-uri 'self'");
    expect(dev).toContain("form-action 'self'");
    expect(dev).toContain("frame-ancestors 'none'");
  });

  /**
   * script-src carries a per-request nonce, so it cannot be compared as a
   * literal — but it must stay strict in both modes, and `'unsafe-eval'`
   * must remain a dev-only concession.
   */
  it("keeps script-src strict, with 'unsafe-eval' confined to development", async () => {
    const dev = directives(await cspFor("development")).find((d) =>
      d.startsWith("script-src")
    );
    const prod = directives(await cspFor("production")).find((d) =>
      d.startsWith("script-src")
    );

    for (const scriptSrc of [dev, prod]) {
      expect(scriptSrc).toMatch(
        /^script-src 'self' 'nonce-[^']+' 'strict-dynamic'/
      );
      expect(scriptSrc).not.toContain("'unsafe-inline'");
    }
    expect(dev).toContain("'unsafe-eval'");
    expect(prod).not.toContain("'unsafe-eval'");
  });

  /**
   * Next reads the nonce back off the *request* headers during SSR, so the
   * two copies of the policy have to agree — a mismatch would strip the
   * framework bundles' nonce and break the page under a policy that looks
   * correct in the response.
   */
  it("attaches the same policy to the request and the response, with a fresh nonce each time", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const first = await proxy(new NextRequest("http://localhost:3000/login"));
    const second = await proxy(new NextRequest("http://localhost:3000/login"));

    const nonceOf = (csp: string) => /'nonce-([^']+)'/.exec(csp)?.[1];
    const firstCsp = first.headers.get("Content-Security-Policy") ?? "";
    const secondCsp = second.headers.get("Content-Security-Policy") ?? "";

    expect(nonceOf(firstCsp)).toBeTruthy();
    expect(nonceOf(firstCsp)).not.toBe(nonceOf(secondCsp));
  });
});

describe("session renewal in the proxy", () => {
  const DAY = 86_400;
  const NOW = Date.parse("2026-12-11T12:00:00Z") / 1000;
  const AUTH_SECRET = "a".repeat(32);
  const key = new TextEncoder().encode(AUTH_SECRET);
  const fiveDaysAgo = NOW - 5 * DAY;
  const originalExpiry = NOW + 2 * DAY;

  beforeEach(() => {
    vi.stubEnv("AUTH_SECRET", AUTH_SECRET);
    vi.stubEnv("NODE_ENV", "production");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW * 1000);
  });

  afterEach(() => vi.useRealTimers());

  function signSession(claims: JWTPayload = {}, signingKey = key) {
    return new SignJWT({
      sub: "admin",
      iat: fiveDaysAgo,
      exp: originalExpiry,
      auth_time: fiveDaysAgo,
      ...claims,
    })
      .setProtectedHeader({ alg: "HS256" })
      .sign(signingKey);
  }

  async function sessionCookie(
    token?: string,
    init: Pick<RequestInit, "method" | "headers"> = {}
  ) {
    const headers = new Headers(init.headers);
    if (token !== undefined) headers.set("Cookie", `session=${token}`);
    const response = await proxy(
      new NextRequest("https://example.com/dashboard", {
        ...init,
        headers,
      })
    );
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "script-src 'self' 'nonce-"
    );
    return response.headers.get("Set-Cookie");
  }

  async function verifyRenewedCookie(cookie: string | null) {
    const renewed = /^session=([^;]+)/.exec(cookie ?? "")?.[1];
    expect(renewed).toBeDefined();
    const { payload } = await jwtVerify(renewed!, key, { subject: "admin" });
    return payload;
  }

  it.each(["GET", "HEAD"])(
    "renews a session past half-life on %s and preserves its original sign-in",
    async (method) => {
      const cookie = await sessionCookie(await signSession(), { method });
      const payload = await verifyRenewedCookie(cookie);
      expect(payload.auth_time).toBe(fiveDaysAgo);
      expect(payload.exp).toBeGreaterThan(originalExpiry);
      expect(payload.exp).toBe(NOW + 7 * DAY);
      expect(cookie).toContain(`Max-Age=${7 * DAY};`);
      expect(cookie).toContain("HttpOnly");
      expect(cookie).toContain("Secure");
      expect(cookie).toContain("Path=/");
      expect(cookie).toContain("SameSite=lax");
    }
  );

  it.each([
    ["fresh", 1],
    ["exactly at half-life", 3.5],
  ])("does not renew a session that is %s", async (_label, daysOld) => {
    const issuedAt = NOW - daysOld * DAY;
    const token = await signSession({
      iat: issuedAt,
      exp: issuedAt + 7 * DAY,
      auth_time: issuedAt,
    });

    expect(await sessionCookie(token)).toBeNull();
  });

  it("caps the renewed token and cookie at 90 days from the original sign-in", async () => {
    const signedInAt = NOW - 88 * DAY;
    const token = await signSession({
      auth_time: signedInAt,
      iat: NOW - 6 * DAY,
      exp: NOW + DAY,
    });

    const cookie = await sessionCookie(token);
    const payload = await verifyRenewedCookie(cookie);
    expect(payload.auth_time).toBe(signedInAt);
    expect(payload.exp).toBe(NOW + 2 * DAY);
    expect(cookie).toContain(`Max-Age=${2 * DAY};`);
  });

  it("does not reissue a session whose expiry already reaches the cap", async () => {
    const token = await signSession({ auth_time: NOW - 88 * DAY });

    expect(await sessionCookie(token)).toBeNull();
  });

  it("renews a legacy session using its issued-at time as the original sign-in", async () => {
    const token = await signSession({ auth_time: undefined });

    const cookie = await sessionCookie(token);
    const payload = await verifyRenewedCookie(cookie);
    expect(payload.auth_time).toBe(fiveDaysAgo);
    expect(payload.exp).toBe(NOW + 7 * DAY);
  });

  // A screen the router keeps makes no request for up to an hour: these reads
  // may be all the proxy sees of someone using the app (ADR-0009).
  it("renews on a private read too, and leaves its headers alone", async () => {
    const response = await proxy(
      new NextRequest("https://example.com/api/overview", {
        headers: { Cookie: `session=${await signSession()}` },
      })
    );
    const payload = await verifyRenewedCookie(
      response.headers.get("Set-Cookie")
    );
    expect(payload.exp).toBe(NOW + 7 * DAY);
    expect(response.headers.has("Content-Security-Policy")).toBe(false);
  });

  it.each([
    ["/api/overview", true],
    ["/api/transactions?fromMonth=2026-01", true],
    ["/api/share-links", true],
    ["/api/health", false],
    ["/api/mcp", false],
    ["/api/public-report?code=x", false],
  ])("sees %s: %s", (url, expected) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(expected);
  });

  it("does not renew a Server Action POST even when its session is due for renewal", async () => {
    const cookie = await sessionCookie(await signSession(), {
      method: "POST",
      headers: { "next-action": "test-action" },
    });

    expect(cookie).toBeNull();
  });

  it.each([
    [
      "wrong secret",
      () => signSession({}, new TextEncoder().encode("b".repeat(32))),
    ],
    ["wrong subject", () => signSession({ sub: "someone-else" })],
    ["garbage", () => "not-a-jwt"],
    [
      "expired",
      () =>
        signSession({ iat: NOW - 7 * DAY, auth_time: NOW - 7 * DAY, exp: NOW }),
    ],
  ])("does not renew an invalid session (%s)", async (_label, token) => {
    expect(await sessionCookie(await token())).toBeNull();
  });

  it("does not issue a session cookie when the request has none", async () => {
    expect(await sessionCookie()).toBeNull();
  });
});
