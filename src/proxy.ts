import { NextResponse, type NextRequest } from "next/server";
import {
  createToken,
  SESSION_COOKIE_NAME,
  SESSION_RENEWAL_THRESHOLD,
  sessionCookieOptions,
  sessionExpiry,
  sessionTime,
  verifyToken,
} from "@/lib/auth";

/**
 * ⚠️ This file is NOT an authentication boundary, and must not become one.
 *
 * It mints a per-request CSP nonce and may renew an already valid session.
 * Renewal never rejects, redirects, deletes a cookie or authorises anything.
 * `src/server/auth-guard.ts` holds the security boundary: `requirePageSession()`
 * in every dashboard page, `requireAuth()`/`requireAuthForAction()` inside every
 * private Route Handler and Server Action. A Server Action reference can be posted to any route regardless of
 * which page rendered it, so this proxy's matcher cannot enforce that boundary.
 * Adding an auth check to this file would not add a layer; it would create a
 * second, weaker place to look for one.
 */

/**
 * A nonce cannot cover `style="..."` attributes — CSP has no mechanism for that,
 * since `style-src-attr` (which `style-src` backstops) accepts only
 * `'unsafe-inline'` or nothing. This app writes inline style attributes on every
 * screen: TanStack Virtual positions each table row with a `transform`, the
 * table declares its grid template inline, and Base UI positions popovers
 * and the mobile drawer the same way. Verified by running the built app with
 * `'unsafe-inline'` withheld and reading the violations the browser reported.
 *
 * So `style-src` keeps `'unsafe-inline'` deliberately. It buys less than it
 * looks like it does: the XSS that matters executes script, and `script-src`
 * below is strict — nonce plus `'strict-dynamic'`, no `'unsafe-inline'`, no
 * host allowlist to bypass.
 */
function buildCsp(nonce: string, isDev: boolean): string {
  return [
    `default-src 'self'`,
    // 'strict-dynamic' makes the browser trust scripts loaded *by* a nonced
    // script, which is how Next's own chunk loading works — without it every
    // generated bundle URL would need enumerating.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // See the comment above: this line is a considered exception, not an oversight.
    `style-src 'self' 'unsafe-inline'`,
    // blob:/data: are what next/image and inline SVG data URIs need.
    `img-src 'self' blob: data:`,
    `font-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    // Server Actions post back to the same origin; nothing here submits anywhere else.
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    /*
     * Production is reached over HTTPS through Cloudflare (see
     * docs/adr/0001-cloudflare-tunnel-ingress.md), so
     * upgrading is exactly right there. `next dev` serves plain HTTP, where
     * the directive rewrites every subresource and form action to https://
     * — nothing local is listening for TLS, so the stylesheet and every JS
     * chunk fail, the page never hydrates, and the login form falls back to
     * a native submit that `form-action 'self'` then blocks.
     *
     * `localhost` hides all of that: browsers treat it as a
     * potentially-trustworthy origin and skip the upgrade. It only bites
     * over a LAN address — which is the only way to open the app on a real
     * phone, and mobile is where this app's primary flows live.
     */
    ...(isDev ? [] : [`upgrade-insecure-requests`]),
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  // Only the matcher's own API entry gets here: data has no script to guard.
  if (request.nextUrl.pathname.startsWith("/api/"))
    return renewSession(request, NextResponse.next());

  // crypto.randomUUID() is available in the proxy runtime; base64 keeps the
  // header value compact and matches what Next's own docs generate.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");

  // Next reads the nonce back out of the *request*'s CSP header during SSR and
  // applies it to the framework and page bundles automatically, so both headers
  // have to be set: the request one for rendering, the response one for the
  // browser.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return renewSession(request, response);
}

/** Puts a later-expiring session on the response, if one is due. */
async function renewSession(request: NextRequest, response: NextResponse) {
  // A Server Action POST can write its own cookie. In particular, a renewal
  // could race the deletion that logout sends back to the browser.
  if (request.method !== "GET" && request.method !== "HEAD") return response;

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const now = sessionTime();
  const session = token ? await verifyToken(token, now) : null;
  if (!session) return response;
  if (session.exp - now >= SESSION_RENEWAL_THRESHOLD) return response;

  const newExpiry = sessionExpiry(session.auth_time, now);
  // Once a token reaches the cap, it can be under half-life on every request.
  // Only write a cookie when the replacement actually buys more time.
  if (newExpiry <= session.exp) return response;

  // A signing failure leaves the existing session and CSP response in place.
  const renewed = await createToken(session.auth_time, now).catch(() => null);
  if (renewed) {
    response.cookies.set(
      SESSION_COOKIE_NAME,
      renewed,
      sessionCookieOptions(newExpiry, now)
    );
  }
  return response;
}

export const config = {
  matcher: [
    {
      /*
       * Static assets and the API carry no inline script, so a nonce for them
       * would be minted and discarded. Prefetches of a route's outline are
       * excluded for the same reason and one more: such a payload is rendered
       * later, under a different request's nonce. The tabs' full prefetches
       * carry neither header and do pass through, which does no harm.
       */
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
    /*
     * The private reads, for renewal alone. A screen the router keeps makes no
     * request for up to an hour, so these may be all there is to tell that the
     * app is being used (ADR-0009). The public ones carry no session.
     */
    "/api/((?!health|mcp|public-report).*)",
  ],
};
