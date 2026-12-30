# The MCP endpoint is a fourth public surface, authenticated by a Cloudflare Access service token

Date: 2026-12-02

## Status

Accepted. Built with the read tools; writes follow (ADR-0006).

## Context

An MCP server lets an AI client (Claude Code) read the admin's Transactions and propose and apply corrections to them (ADR-0006). The client runs on the admin's own machine, and the data lives on the production VPS behind a Cloudflare Tunnel (ADR-0001 on ingress), so the server is a Streamable HTTP Route Handler inside the app, reachable through the tunnel.

That makes it a **fourth public surface**, next to `login`, `/api/public-report` and `/api/health`. It is also the most powerful one: it can rewrite hundreds of Transactions in one call. The session cookie cannot be used to authenticate it, because an MCP client has no browser session.

## Decision

- The endpoint is served on a **dedicated MCP hostname**, on the same tunnel and Traefik service as the app. A whole-host Cloudflare Access self-hosted application covers it, with a **Service Auth** policy that names one specific service token rather than "any service token".
  - A path-scoped app on the main hostname was rejected. Cloudflare's docs do not say whether paths outside the app's scope stay public, and strict mode would put `/login`, `/p/[code]` and `/api/health` at risk.
- **The route guard is the security boundary, not Access.**
  - The guard verifies `Cf-Access-Jwt-Assertion` with `jose` against the team's JWKS: RS256, the team's `iss`, the application's `aud`, and `common_name` equal to the service token's Client ID.
  - It refuses any request whose `Host` is not the MCP hostname.
  - It reuses the existing Origin check.
  - A startup assertion, next to `assertAuthSecret()`, refuses to boot when the team, AUD tag or Client ID is missing. *Amended 2026-12-30:* only when some of the settings are there. With none of them the endpoint is off and answers 404, so an upgrade does not take down an instance that never set it up.
- **The origin holds no secret.** A misconfigured Access policy, or a future path that reaches the origin without the tunnel, still cannot produce a correctly signed JWT for this `aud`.
- On the client, the token is sent as the `CF-Access-Client-Id` / `CF-Access-Client-Secret` headers. It is configured at **user scope**, with the secret read from the macOS Keychain by a `headersHelper`, and never in `.mcp.json`, because this repository is public.
- The token lifetime is 1 year, with Cloudflare's expiry alert on, and the inactive-token cleanup set to its maximum.

## Considered options

- **A static app-level bearer only.** Rejected. It gives one layer, with a long-lived write-capable secret held by the origin and accepted from the whole internet.
- **Service token plus an app bearer.** Rejected. Both secrets sit in the same client config, so stealing it gives both, and the JWT check already covers a Cloudflare-side misconfiguration.
- **Cloudflare Access Managed OAuth for MCP.** Deferred, not rejected. Its pairing with Claude Code is unproven and has broken across client versions. The origin's JWT check would stay the same, so switching later changes only which identity claim is pinned.

## Consequences

- CLAUDE.md's "exactly three public surfaces" paragraph becomes four, and this ADR is the reason.
- Verified on 2026-12-30 through the real edge, tunnel and Traefik, against a container that echoed what reached it:
  - The Free plan includes service tokens, and strict mode is off.
  - No token, or a wrong secret, gets a 401 at the edge, on every path and method tried.
  - With the token, the origin receives `Cf-Access-Jwt-Assertion`, with `common_name` equal to the Client ID and an empty `sub`. The Client Secret is removed on the way.
  - An assertion the client sends itself is overwritten. A valid one without the token is refused, so a leaked assertion does not get past Access.
  - Streamed responses arrive unbuffered.
  - The main hostname stays public.
