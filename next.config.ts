import { readFileSync } from "node:fs";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { VERSION_HEADER } from "./src/lib/app-version";

/** Next rejects anything but `[A-Za-z0-9_-]` in a `deploymentId`: "2.7.1" -> "2-7-1". */
export function deploymentIdFor(version: string): string {
  return version.replace(/[^A-Za-z0-9_-]/g, "-");
}

/**
 * `package.json`'s `version` is the single source of the app's version:
 * release-please bumps it in the release commit, so on a tagged image it is the
 * release tag. It feeds three things below — `deploymentId`, the
 * `X-App-Version` response header, and the copy the client bundle is built
 * with (`env`). Read as a file rather than imported so the config loader needs
 * no JSON-module support.
 */
const { version } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8")
) as { version: string };

/**
 * next-intl is an exception to CLAUDE.md's TanStack → shadcn → Tailwind order:
 * none of the three does i18n, and ICU plurals/interpolation are what a
 * hand-rolled catalog would end up reimplementing badly.
 *
 * The plugin only adds an alias for the request config and, with
 * `createMessagesDeclaration`, writes `messages/vi.d.json.ts` on `next
 * typegen`/dev/build — the exact message types that make a missing ICU
 * argument a compile error. `pnpm run typecheck` already runs `next typegen`
 * before `tsc`, so the generated file is gitignored rather than committed.
 * Everything in `nextConfig` below passes through it untouched.
 */
const withNextIntl = createNextIntlPlugin({
  requestConfig: "./src/i18n/request.ts",
  experimental: {
    createMessagesDeclaration: "./messages/vi.json",
  },
});

const nextConfig: NextConfig = {
  output: "standalone",
  /**
   * Version skew: with a deployment ID Next hard-reloads instead of
   * client-navigating whenever the client's ID differs from the server's, and
   * stamps `data-dpl-id` on `<html>` and `?dpl=` on asset URLs. The version is
   * the ID (dots swapped for hyphens — Next accepts only alphanumerics,
   * hyphens and underscores), so every release is its own deployment. A service worker is not
   * the answer here and does not exist (#180 chose online-only).
   */
  deploymentId: deploymentIdFor(version),
  /**
   * The client's own built-in version, inlined at build time. `fetchJson`
   * compares it with the `X-App-Version` header of every response (see
   * `src/lib/version-skew.ts`). `env` entries are always bundled, which is the
   * point — it is public.
   */
  env: { NEXT_PUBLIC_APP_VERSION: version },
  /**
   * Enabled now rather than earlier because the codebase was already
   * compiler-clean: eslint-plugin-react-hooks@7's flat.recommended turns on the
   * full React Compiler rule set (purity, immutability,
   * preserve-manual-memoization, set-state-in-render, refs, globals, …) and the
   * repo passes it with exactly one suppression, in transaction-data-table.tsx.
   *
   * Manual useMemo/useCallback are deliberately left in place — the compiler
   * honours them (preserve-manual-memoization enforces that), and removing them
   * is a behaviour change that belongs in its own PR, not smuggled in with the
   * flag that makes it possible.
   */
  reactCompiler: true,
  // better-sqlite3 is a native addon — keep it a runtime `require` rather than
  // letting Next try to bundle it.
  serverExternalPackages: ["better-sqlite3"],
  /**
   * File tracing follows static requires fine, but binding.js resolves its
   * prebuild with a *computed* path (`path.join(__dirname, "prebuilds", target
   * + ".node")`), which tracing cannot see through. Without this the
   * standalone output ships without the addon and fails at runtime, not at
   * build time — see PR 10's `find .../linuxmusl-*.node` build-time control,
   * which exists precisely because this is silent otherwise. Both arches
   * included for multi-arch image builds; each prebuild is ~2.3MB.
   *
   * `@swc/helpers` (a real, correctly-installed dependency of `next` itself —
   * confirmed present in the full, untraced `node_modules`) is the same class
   * of tracing gap under pnpm's virtual store: the standalone output's own
   * `require-hook.js` resolves it through a path tracing doesn't follow,
   * throwing `Cannot find module '.../@swc/helpers/esm/_interop_require_default.js'`
   * at container startup — found by actually running the built image against
   * real data (PR 10), not just building it; a build that "succeeds" here
   * still produces a standalone bundle that crashes on its first request.
   * Wildcarded on version so a future `@swc/helpers` patch bump (pulled in
   * transitively by `next` itself) doesn't silently reopen this gap.
   */
  outputFileTracingIncludes: {
    // Each prebuild is a flat `<platform>.node` file, not a directory.
    "/**": [
      "./node_modules/better-sqlite3/prebuilds/linuxmusl-*.node",
      "./node_modules/.pnpm/@swc+helpers@*/node_modules/@swc/helpers/**",
    ],
  },
  typedRoutes: true,
  /**
   * TypeScript runs side-by-side per the TS 7 release notes: `typescript` is
   * aliased to `@typescript/typescript6` (the classic compiler *API*, which
   * typescript-eslint still needs — its peer range stops at `<6.1.0`), while
   * `@typescript/native` is real TS 7 and owns the `tsc` binary that
   * `pnpm run typecheck` calls.
   *
   * Next's own type step resolves `typescript`, so it runs TS 6 through that
   * package's `bin/tsc6`. This used to need `experimental.useTypeScriptCli:
   * false`, because Next before 16.3.4 looked only for `bin/tsc`; later
   * releases accept a `tsc<major>` bin as well. If a Next upgrade ever fails
   * with "do not have the required package(s) installed", that detection is
   * the thing to check.
   */
  experimental: {
    /**
     * How long the client keeps a screen it has prefetched in full, in seconds.
     * An hour is safe because such a screen carries no figures (ADR-0009). Pages
     * that were not prefetched (`dynamic`) keep Next's default of none.
     */
    staleTimes: { static: 3600 },
    /**
     * Runs the React Compiler as native code inside Turbopack instead of as a
     * Babel pass, so Babel never enters the build pipeline and
     * `babel-plugin-react-compiler` is not a dependency at all.
     *
     * Chosen over the documented Babel path on measurements, not preference —
     * three builds each on a clean `.next`, against a control with the compiler
     * off:
     *
     *   | config   | build (median) | memo-cache slots in the client chunks |
     *   |----------|----------------|---------------------------------------|
     *   | off      | 11.31s         |   0   ← control                       |
     *   | Babel    | 18.51s (+64%)  | 212                                   |
     *   | Rust     | 13.45s (+19%)  | 212                                   |
     *
     * Same amount of compiled output either way: 30 of 35 client chunks are
     * byte-identical between the two, and the totals differ by 45 bytes across
     * 2.2MB. `experimental` here is about the flag's stability, not the
     * output's.
     *
     * The cost this trades against is memory on the self-hosted runner, which
     * has no swap and OOM-killed `next-build` once already (see PR #127). The
     * Babel path spreads its work across Node workers while this one adds to
     * the single Turbopack process — the exact process the kernel killed. If a
     * Build step ever exits 137, reverting is this line plus reinstalling
     * `babel-plugin-react-compiler`.
     */
    turbopackRustReactCompiler: true,
  },
  /**
   * Static headers only. The Content-Security-Policy is set in `src/proxy.ts`
   * instead, because it carries a per-request nonce and nothing here can vary
   * per request.
   *
   * `X-Frame-Options` is redundant with the CSP's `frame-ancestors 'none'` for
   * any browser released this decade, and is kept for the ones that are not.
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Static, because the value is known at build time. Public on
          // purpose: it also appears on every page as the Manage footer.
          { key: VERSION_HEADER, value: version },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            // The app asks for none of these. Denying them means an injected
            // script cannot ask on its behalf either.
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  // Old TanStack Router paths, kept live for bookmarks/screenshots that named
  // them — same redirects those routes' now-deleted src/routes/index.tsx,
  // dashboard/links.tsx and dashboard/manage/index.tsx used to define.
  //
  // `/dashboard/categories` is deliberately NOT among them any more. ADR-0001
  // says the retired vocabulary gets no redirects: a redirect layer is exactly
  // where the word `category` would survive forever, and for a single-user
  // application a broken bookmark costs one retype.
  //
  // `/dashboard/manage` is kept for old links. The "Quản lý" tab goes straight
  // to the screen instead, or every tap would wait for the server twice. Its
  // destination has to name a route that exists: it pointed at the deleted
  // `.../categories` for a while, and neither the compiler nor the route table
  // checks a destination (`route-targets.test.ts` does).
  async redirects() {
    return [
      { source: "/", destination: "/dashboard", permanent: false },
      {
        source: "/dashboard/links",
        destination: "/dashboard/manage/links",
        permanent: false,
      },
      {
        source: "/dashboard/manage",
        destination: "/dashboard/manage/purposes",
        permanent: false,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
