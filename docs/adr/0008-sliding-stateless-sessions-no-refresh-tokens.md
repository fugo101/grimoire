# Sliding stateless sessions, no refresh tokens

Date: 2026-12-11

## Status

Accepted.

## Context

The admin is signed out every seven days even with daily use because the session is issued once, at login. Signing in again is extra friction in an installed iOS Home Screen app, which has a separate cookie jar from Safari.

## Decision

Keep the stateless HS256 JWT with `sub: "admin"` in the httpOnly `session` cookie. Record the original sign-in in `auth_time` and preserve it across renewals. For legacy tokens, use `iat` as the sign-in time.

The proxy can renew a verified session cookie on GET or HEAD when less than 3.5 days remain. The new expiry is seven days from now, capped at 90 days after `auth_time`. The cookie's `Max-Age` matches the new token's remaining lifetime. Write it only if the new expiry is strictly later, so requests near the cap leave an already capped cookie alone. Server Action POSTs can set or delete their own cookies without racing a renewal on that response.

Requests with an absent or invalid cookie continue without renewal. `requireAuth()` and `requireAuthForAction()` enforce authentication inside each private Route Handler and Server Action. There is no server-side session store.

## Considered options

- **Longer fixed lifetime, such as 30 days.** This reduces sign-ins but extends the life of a stolen cookie and still signs out active users when the fixed deadline arrives.
- **Access and refresh token pair.** On a single same-origin server, both httpOnly cookies live in the same jar and would be exposed together. The benefit of a refresh token is server-side rotation with reuse detection, which needs a table. Concurrent requests can rotate the same token and falsely trigger reuse detection, signing out the admin just as an iOS app resumes and fires several requests. Since `/api` bypassed the proxy at the time (private reads no longer do, see ADR-0009), `fetchJson` would also need to refresh and retry after a `401`.
- **Database-backed opaque sessions.** These allow per-device revocation. If the app needs more users or per-device sign-out, the upgrade path is to change how `src/lib/auth.ts` reads and writes the cookie value.

## Consequences

- There is no per-device revocation. Rotating `AUTH_SECRET` signs out every device. Safari and the installed iOS app have separate cookie stores after installation, so their normal sign-outs are independent.
- Private `/api` reads renew the session as page requests do. They did not until [ADR-0009](0009-screens-are-drawn-from-the-client-cache.md), which left an active admin with hardly any page request to renew on.
- The session ends at most 90 days after sign-in, even with continued use.
- A renewal can outlive a sign-out. If a page request that renews the cookie is still in flight when logout's response deletes it, the renewal's `Set-Cookie` lands last and the device stays signed in. Server-side state would not close this, because that request usually passed the proxy before logout reached the server. The window is narrow: a token renews once on the first request after half-life, and later requests carry the fresh token. If a sign-out ever seems not to have taken, sign out again or rotate `AUTH_SECRET`.
