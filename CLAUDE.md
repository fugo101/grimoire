# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Grimoire is a self-hosted expense tracker with Vietnamese UI and VND currency. Single-admin JWT auth, SQLite storage, mobile-first responsive design.

Every transaction is described by two **independent** dimensions: a **Purpose** (what the money was for) and a **Funding Source** (which pot it came from). They are flat sets with no hierarchy, and knowing one tells you nothing about the other. The vocabulary is not negotiable and the word "category" is retired — see `CONTEXT.md` for the glossary and `docs/adr/0001-two-dimensions-instead-of-a-category-tree.md` for why the tree that used to encode both at once had to go.

## Library priority

When something new is needed, pick in this order — whichever is named first wins:

1. **TanStack first** — Query, Table, Form, Virtual, Store, Pacer.
2. **shadcn first** — if TanStack has no answer, take the component from shadcn (the `base-nova` registry, built on Base UI).
3. **Tailwind first** — if neither does, build it with Tailwind utilities rather than pulling in another CSS or UI library.

Only reach outside those three when none of them has a solution, and record why in the PR description.

Accepted exceptions: **next-intl** (none of the three does i18n, and ICU plurals/interpolation are what a hand-rolled catalog would reimplement badly), **liqui** (the glass look was asked for by the owner, and none of the three has the material: `@liqui-design/glass` is the kernel, pinned exactly, and most of `src/components/ui/` is its registry source, copied and built on the same Base UI), **@modelcontextprotocol/server** (none of the three speaks MCP, and two protocol versions over Streamable HTTP are what a hand-rolled endpoint would get wrong), plus `jose`, `drizzle-orm`, `better-sqlite3`, `zod` and `server-only`.

liqui leads and we follow: never put a border, background, ring, shadow, radius or text colour of ours on one of its surfaces; use its `--lq-*` tokens and the `variant`, `size`, `glass` and `contentClassName` props. The copies are updated by hand, **never with the shadcn CLI**, which would undo the departures. Those, their reasons and the steps for a newer version are in `docs/design/so-tren-may.md` under "Glass"; a departure that is not in its table is a mistake.

## Commands

| Command | Purpose |
|---|---|
| `pnpm run dev` | Start dev server |
| `pnpm run build` | Production build → `.next/standalone` |
| `pnpm run start` | Serve the production build |
| `pnpm run lint` | ESLint check |
| `pnpm run lint:fix` | ESLint auto-fix |
| `pnpm run format` | Prettier format |
| `pnpm run format:check` | Prettier check (runs in CI) |
| `pnpm run test` | Vitest, single run (runs in CI) |
| `pnpm run test:watch` | Vitest in watch mode |
| `pnpm run db:push` | Push Drizzle schema to SQLite (local iteration only) |
| `pnpm run db:generate` | Generate a versioned migration from schema changes |
| `pnpm run db:studio` | Open Drizzle Studio for DB inspection |

Tests run on Vitest (`pnpm run test`). They drive real SQLite files rather than mocking the database, and the one test that seeds from the gitignored production snapshot self-skips where that file is absent. CI (`.github/workflows/ci.yml`) runs lint, `format:check`, type-check, the test suite, `pnpm audit`, and build on a self-hosted Linux runner. Fork PRs are blocked from CI. The runner is a small, swap-less box, so `ci.yml` sets `MALLOC_ARENA_MAX`/`NODE_OPTIONS` at the job level as a standing memory mitigation — don't remove them without knowing why (a real CI OOM incident is what put them there).

Those checks prove the code compiles, is formatted, and passes the tests that happen to exist — the suite is thin and covers nothing like every path. **Behaviour has to be verified by running it**, and a check that something is now rejected means little on its own: pair it with a control that must still pass, or a broken build looks identical to a working guard. Migrations especially need exercising against a copy of a real `data.db`, not just a fresh one — the fresh path is the one that cannot break.

Node version is pinned to 26 by `.nvmrc`, and CI plus the Docker image match it.

**TypeScript runs side-by-side (TS 7 + TS 6).** `tsc` is TypeScript 7 (the Go compiler), installed as `"@typescript/native": "npm:typescript@^7"`; the `typescript` specifier is aliased to `@typescript/typescript6`, which still ships the classic JS compiler API. TS 7.1 added a *new* API, but typescript-eslint's peer range is still `typescript <6.1.0` and its TS 7.1 backend is experimental and only serves type-aware rules, which this repo does not use — so the lint layer resolves `typescript` and gets TS 6. Consequences: `pnpm run typecheck` is TS 7, while `pnpm run lint` and Next's own type step (which finds the alias's `bin/tsc6`) are TS 6. Collapse this back to a single `typescript` dependency once a stable typescript-eslint accepts `typescript` 7 in its peer range and lint runs without TS 6 installed. `typecheck` passes `--incremental false` on purpose: a stale `tsconfig.tsbuildinfo` has hidden real errors (#156), so use it too when calling `tsc` by hand.

## Setup

```bash
pnpm install
cp .env.example .env.local  # set ADMIN_USERNAME, ADMIN_PASSWORD, AUTH_SECRET (32+ chars), DATABASE_URL
pnpm run dev  # migrations apply automatically on startup (src/instrumentation.node.ts)
```

## Architecture

**Stack:** Next.js 16 (App Router) · next-intl · TanStack Query · TanStack Table · TanStack Form · TanStack Virtual · React 19 · TypeScript · Tailwind CSS 4 · Base UI (shadcn) · Drizzle ORM · SQLite · jose (JWT)

The static `public/manifest.webmanifest` is linked only from the dashboard and login segments, so the Public Report never offers an install. The app stays online-only, with no service worker, because a Public Report must always show current data. `themeChrome()` supplies the viewport's theme colours and `persistTheme()` updates them in place when the theme changes. Overscroll is disabled only on dashboard screens in standalone mode (`[data-app-shell]`), never on a Public Report.

### Layers

- **App Router** (`src/app/`) — Root layout at `src/app/layout.tsx` reads the theme cookie via `cookies()` for the shell and viewport and forces `export const dynamic = "force-dynamic"` (load-bearing — see below). Protected pages live under `src/app/dashboard/**`, each page guarded by its own `requirePageSession()`; `src/app/login/` and the public shared report at `src/app/p/[code]/` (its own segment-scoped `not-found.tsx`/`error.tsx`, deliberately **no** `loading.tsx` — see below). Every `page.tsx`/`layout.tsx` does exactly three things, after `requirePageSession()` where it is private: parse `searchParams`/read `cookies()`, prefetch into a per-request `QueryClient` (a dashboard page only inside `if (await isPageLoad())`, ADR-0009), and render exactly one `"use client"` view wrapped in `<PageFigures>` (`<HydrationBoundary>` in the dashboard layout) — it never imports `components/ui/*` or a feature component directly.
- **Server layer** (`src/server/`) — Mutations live in `*.actions.ts` (`"use server"`, 16 total), returning `{ success, error? }` (`ActionState`) for business-rule failures — `error` is a catalog key plus values (`{ key, values? }`), never prose; the client translates it with `useErrorMessage()` (ADR-0004). Reads split two ways: Route Handlers (`src/app/api/*/route.ts`) back client-side `fetchJson` calls from `src/lib/api.ts`; plain functions in `*.queries.ts`/`src/lib/db/queries.ts` are what RSC pages call **directly** during prefetch — never their own Route Handler, which would be a self-fetch from the server back to itself. A third tier, `*.server.ts` (`dimensions.server.ts`, `transactions.server.ts`, `share-links.server.ts`), holds the shared Drizzle logic called from the actions/queries above it — despite the name, these are live business logic, not a TanStack leftover. The first two hold every write to a Purpose, Funding Source or Transaction as a synchronous function that takes the database transaction, so several can share one (ADR-0006), opened with `writeTransaction()` from `src/lib/db/index.ts`; they check neither the session nor the input's shape, which is their caller's job. `dimensions.server.ts` is where the create/rename/delete mechanism both dimensions share lives, including the rule that neither can be deleted while transactions point at it; `purposes.actions.ts` and `funding-sources.actions.ts` are thin wrappers over it, separate so the two dimensions keep separate public surfaces.
- **Query options** (`src/lib/query-options.ts`) — `queryOptions()` factories. The query keys double as the invalidation map. Their `queryFn`s call `fetchJson` against `app/api/*` — client-side only; RSC prefetch bypasses this entirely (see above).
- **Queries** (`src/lib/db/queries.ts`) — Read-only Drizzle access. Server functions wrap these; the module is server-only.
- **Schema** (`src/lib/db/schema.ts`) — Drizzle table definitions: `purposes` and `fundingSources` (both flat — **no parent column, deliberately**), `transactions` (a required FK to each), `shareLinks`, and the `shareLinkPurposes` junction. Uses UUIDv7 for IDs, nanoid(12) for auto-generated share-link codes. Names carry no unique index; the reason differs per table and is documented on the schema itself.
- **Validation** (`src/lib/schemas.ts`) — Zod schemas, shared between TanStack Form and the Server Actions' own re-validation of input. Route Handlers do not validate their URLs here: they parse them with the same `read*Search` parsers as their pages (see Data flow). Their messages are catalog keys written through `msg()`, translated by `<FieldError>`; a constraint a user can trip without a key reads as the generic `validation.invalid` (ADR-0004).
- **Features** (`src/features/`) — Feature-scoped components: `transactions/` (form, `ledger*.tsx` on TanStack Table/Virtual, `transaction-record.tsx`, filters, `period-chart.tsx` in plain elements, shared with the Public Report), `dimensions/`, `share-links/`, `overview/`, `public-report/`. `dimensions/` serves **both** Purposes and Funding Sources from one set of components: the mechanism is shared so the two cannot drift into behaving differently, while every user-facing word lives in that dimension's own catalog subtree (`dimensions.purpose` / `dimensions.fundingSource`, picked by `namespace` in `dimension-copy.ts`) so they stay plainly distinct on screen — a type assertion there fails the build if the two subtrees' keys drift apart.
- **Design** — `docs/design/so-tren-may.md` holds the visual rules (type, colour tokens and their jobs, layout, charts, wording); `src/styles/app.css` implements the tokens. The readers of a Public Report are older relatives: plain and unambiguous wins over clever. The page changes shape once, at `desk:` (62rem). Sizes are liqui's and the same everywhere; whoever has large text on in their phone gets everything larger through the root font size (`src/lib/text-size.ts`), so write measures in rem and never set a font size on `<html>`. What a Public Report does differently is words and layout (`CloseInWords`, `in-data-reader:`), never size. A theme name added to `app.css` that is not a Tailwind default (`text-small`, `min-h-hit`) must also be listed in `src/lib/utils.ts`, or `cn()` drops it.
- **Components** (`src/components/`) — Reusable UI primitives in `ui/` (liqui/Base UI; see Library priority). App-level shared components at root: `ResponsiveModal` (dialog on desktop, drawer on mobile), `PreferencesMenu` (theme and sign-out behind one button), `ThemeButton` (the one light/dark switch), `HeadlineAmount` and `Meter` (a total, and a share as a length), `TextField` and `AmountField` (a label, its field and its error in one piece; the second groups VND digits and keeps the caret), `SaveBar` (the save buttons that stay at the foot of a form), `SubmitButton`, `ConfirmDialog`, `CopyButton`, `PendingIndicator`, `CenteredMessage` (every full-page status), `FieldError` (a form field's first error, translated from its catalog key). Choosing a Purpose or a Funding Source inside a form goes through `features/dimensions/dimension-picker.tsx`.

### Data flow

**The router keeps screens, TanStack Query keeps figures** ([ADR-0009](docs/adr/0009-screens-are-drawn-from-the-client-cache.md)). When the browser loads a page (`isPageLoad()` in `src/server/page-load.ts`), `page.tsx` calls the plain query function directly and seeds the cache via `queryClient.setQueryData(xQueryOptions(...).queryKey, await getX(...))` — never `ensureQueryData`/`prefetchQuery`, which would trigger the self-fetch described above — so SSR renders real data and hydration reuses it. When the router fetches the page it carries no figures, because the tabs are prefetched in full and kept for an hour: reading any outside `isPageLoad()` would show them long after a save. The Public Report's page always reads.

Every view reads through `useScreenQuery` (`src/hooks/use-screen-query.ts`), never `useSuspenseQuery`. It returns what the cache has at once, and `isUpdating` while that must not pass for the answer: another month's or filter's figures, or those a save has invalidated. Whatever holds the figures then takes the `outdated` class, and `<FigureLabel>` says "Đang tải…" after 0.3 s. `dataKey` says which period the figures belong to; label them from it and not from the URL. `data` is `undefined` until the first answer, and the view then draws its own shape with a `Skeleton` where each name and figure will be, on the same grid as the real thing. The rule behind all of it: right after the owner saves, an old figure must never look current.

**A month or filter changes with `showSearch(href)`** (`src/hooks/use-url-search.ts`), a `history.pushState` that Next follows without asking the server for the page; the view reads the URL with `useUrlSearch(readXSearch)`. A step to another period is a `<StepLink>`, a real link that works before hydration too. `src/lib/search-params.ts` is where each route's URL contract is written down once: a `page.tsx` parses `searchParams` there, and its client view parses the same URL with the same function and builds its query key, its hrefs and its `queryFn`'s API request from it — and the Route Handler on the other end of that request parses it again. That is four places one parameter name could otherwise be spelled differently. **A `page.tsx` and its Route Handler both call `readOverviewSearch`/`readTransactionSearch`/`readPublicReportSearch`** (the route via `fromURLSearchParams`), and the `queryFn` and the hrefs both serialize through `toSearchParams` and its siblings, so every name lives in that one module. `src/app/api/read-parity.test.ts` drives the client's own request URL through each real Route Handler and checks it filters exactly as the page's direct call does. Spelling the two halves out per route instead is how `/p/[code]` once kept reading a renamed parameter: the parsers take `unknown`, so a wrong key is not a type error and zod strips it, and the filter silently did nothing on the server while the client honoured it.

Mutations mark their keys with `markOutdated()` (`src/lib/mark-outdated.ts`), never with `invalidateQueries` alone, which lets a read from before the save arrive after it and pass for current. The bare prefix covers every filter combination:

| Mutation | Invalidates |
|---|---|
| transactions | `["transactions"]`, `["overview"]` |
| Purposes | `["purposes"]`, `["transactions"]`, `["overview"]`, `["shareLinks"]` |
| Funding Sources | `["fundingSources"]`, `["transactions"]`, `["overview"]` |
| share links | `["shareLinks"]` |

Both dimensions reach into `["transactions"]` because their names render inside the transaction list, and into `["overview"]` because it rolls up by Purpose and splits by Funding Source. Purposes additionally reach into `["shareLinks"]` because a link's scope is a list of Purposes — the links screen renders their names, and deleting one detaches it from every link that named it. Funding Sources deliberately do **not**: a link's scope is one-dimensional (ADR-0002). The per-dimension list lives in `src/features/dimensions/dimension-copy.ts`. Sign-out has no session query to invalidate — it calls `queryClient.removeQueries()` (evict everything, since there's nothing narrower left to target), then `router.replace("/login")`, then `router.refresh()` to clear the App Router's own cached RSC payload so Back doesn't resurrect the dashboard.

### Auth

Single-admin JWT (HS256, `sub: "admin"`) in an httpOnly `session` cookie via `src/lib/auth.ts` (jose). Credentials from `ADMIN_USERNAME`/`ADMIN_PASSWORD`, secret from `AUTH_SECRET` (32+ chars).

Sessions have a sliding seven-day lifetime. On page requests and private `/api` reads (GET or HEAD), the proxy can renew a verified token once it has less than half its lifetime left. Expiry is capped at 90 days after the original sign-in (`auth_time`). Legacy tokens use `iat` as the original sign-in. For an emergency sign-out on every device, rotate `AUTH_SECRET`. [ADR-0008](docs/adr/0008-sliding-stateless-sessions-no-refresh-tokens.md)

Every entry point checks the session for itself, through `src/server/auth-guard.ts`, and nothing above it does so on its behalf:

- **`requirePageSession()` is the first line of every page under `src/app/dashboard/`**, and of the layout, for what the layout reads. A layout's check does not cover the pages below it: Next renders the two independently, and does not render the layout again when the client moves between screens. `src/app/dashboard/page-session.test.ts` finds every page on disk and runs it with and without a session; `src/app/api/session.test.ts` does the same for Route Handlers.
- **`requireAuth()`/`requireAuthForAction()`** are the same boundary for Route Handlers and Server Actions. A Server Action reference is a stable ID postable to *any* route regardless of which page rendered it — not just the calling page's own URL — so a path-based guard genuinely cannot be the real boundary. **Every private page, Server Action and Route Handler must carry its own check, no exceptions.** Besides the sign-in page and the Public Report's own page, there are exactly four public surfaces: `login` (Server Action); the `/api/public-report` Route Handler (deliberately unauthenticated, backing `getPublicReport` for `/p/[code]` readers who never sign in); `/api/health`, which cannot be authenticated because the caller that matters — Docker's `HEALTHCHECK`, running inside the container — has no cookie jar. It answers `{ ok: true }` and nothing else, because the caller needs nothing more — not because the version is secret (it is public now: the `X-App-Version` header on every response, and the Manage footer); and `/api/mcp`, for an AI client that has no session. Adding a fifth is a decision, not a detail.

`/api/mcp` is guarded by `guardMcpRequest()` in `src/server/mcp-auth.ts`: it answers only on `MCP_HOST` and only with an assertion Cloudflare Access signed for one service token (ADR-0005). It is off while its four `MCP_*` variables are unset, and `readMcpConfig()` refuses to boot with only some of them. Its tools are in `src/server/mcp-tools.ts` and never return a Share Link's code. Their English is for the model, so it stays out of the catalog. Only `apply_changes` writes: a batch of the operations the UI already has (`src/server/mcp-changes.ts`), all or nothing, after a snapshot into `snapshots/` beside the database (`src/lib/db/snapshot.ts`), and only with a human approving it in the client (ADR-0006). A new kind of write belongs in the shared `*.server.ts` cores first. Do not add one for merging or splitting.

`AUTH_SECRET` must be at least 32 characters and must not be the old `.env.example` sample; `assertAuthSecret()` runs from `src/instrumentation.node.ts` so a weak secret fails at startup rather than at the first login. `assertAdminCredentials()` runs beside it and refuses to boot with an empty `ADMIN_USERNAME`/`ADMIN_PASSWORD` or a shipped-default password.

`login` is rate-limited per client: `src/lib/client-ip.ts` turns `CF-Connecting-IP` into a key (IPv6 by /64, nothing else read — see `docs/adr/0001-cloudflare-tunnel-ingress.md`), `src/lib/login-rate-limit.ts` holds the in-memory counters, and `src/server/request-ip.ts` is the only part that touches `headers()`. The limit runs before the input is parsed, so a malformed payload cannot skip it.

CSRF is layered per transport: Server Actions get Next's built-in Origin/Host check for free. Route Handler reads get an explicit one via `guardApiRequest()` in `src/server/http-auth.ts`, on top of the auth check.

### Database

SQLite via better-sqlite3 with Drizzle ORM (`src/lib/db/index.ts`). WAL mode + 5s busy timeout. `DATABASE_URL` defaults to `./data.db` if unset. The connection is opened lazily (`getSqlite()`/`getDrizzle()` behind a `Proxy`, so importing the module is free) and cached on `globalThis` as the standard `next dev` HMR-safe singleton idiom.

**Migrations:** Versioned SQL migrations in `drizzle/` are the source of truth. After editing `schema.ts`, run `pnpm run db:generate` and commit the migration. They apply automatically on server startup via `src/lib/db/migrate.ts`, called from `src/instrumentation.node.ts`, itself invoked via `src/instrumentation.ts`'s `register()` hook (Next's own instrumentation convention) — explicitly skipped during `NEXT_PHASE=phase-production-build`, so `next build` never opens the database (enforced directly by CI's and the Docker build's `test ! -f data.db` steps). `migrate.ts` auto-baselines pre-existing databases (created by the old `db:push` flow with no `__drizzle_migrations` ledger): it stamps them as applied up to the migration matching their current columns, so existing volumes upgrade in place without `table already exists` / `duplicate column` errors. **Every new migration needs a matching `SCHEMA_PROBES` entry** or legacy databases replay incorrectly. `pnpm run db:push` remains for quick local iteration only.

**Date handling:** `transactions.date` is an ISO string `YYYY-MM-DDTHH:mm`. Month filtering compares string prefixes — `fromMonth` uses `>= "${month}-01"`, `toMonth` uses `< "${month}-~"` (see `monthEnd` in `queries.ts`). No `Date` math in SQL; lexicographic string ordering on ISO dates is the mechanism.

## Key Conventions

- **Path alias:** `@/*` maps to `src/*`
- **Vietnamese UI, via a catalog:** All user-facing text is in Vietnamese and lives in `messages/vi.json` (next-intl, *without* i18n routing — `src/i18n/request.ts` is the one place a request's locale is decided, and it is `"vi"` until a second language exists). Components call `useTranslations()` (Server Components may use it too, or `getTranslations()` when async); an ESLint `no-restricted-syntax` rule rejects Vietnamese in any string, template or JSX text under `src/` outside tests, and `src/lib/no-hardcoded-copy.test.ts` keeps that rule honest. It sees diacritics only, so an unaccented word ("Link", the chart's "Th.7") still has to be caught by eye. Keys are type-checked, and `pnpm run typecheck`'s `next typegen` generates `messages/vi.d.json.ts` (gitignored) so a missing ICU argument is a compile error too. Route Handler error bodies are English machine codes, not catalog entries — nothing displays them. Amounts are always VND; the locale only changes how they are written. Components format through `useFormatters()`, which binds `src/lib/format.ts`'s pure, locale-taking functions to the active locale and the catalog's words.
- **A Purpose's mark:** a plain square whose colour is a hash of the Purpose's id (`src/lib/purpose-tone.ts`), drawn by `PurposeMark`. Nothing stores or sends it. Never colour a Purpose by rank or by its position in a list: the same Purpose would change colour from month to month. A Funding Source never has a mark.
- **Responsive pattern:** `useMediaQuery` hook (`src/hooks/use-media-query.ts`) with `ResponsiveModal` — Dialog from 36rem of window (`DIALOG_QUERY`), Base UI Drawer below that with its virtual-keyboard provider and swipe dismissal from the handle or header ([ADR-0007](docs/adr/0007-replace-vaul-with-base-ui-drawer.md)). Its `getServerSnapshot: () => false` means the server always renders the Drawer branch and desktop clients swap after hydration; that is a legitimate transition, not a mismatch.
- **Form pattern:** TanStack Form with `form.Field` render-props and the shared Zod schema on `validators.onSubmit`. Form values must be typed as the schema's **input** (`z.input<>`, e.g. `PurposeFormValues`), not its output — TanStack Form matches a Standard Schema invariantly and the two differ at every optional field. Server-side failures go to local state, not the form error map. A form in a `ResponsiveModal` passes `kind="form"`: the body then has no bottom padding of its own, because `SaveBar` is sticky and brings it. A refused submit calls `focusFirstInvalid()` so the first field in error is on screen and focused, and `useUnsavedGuard()` makes the sheet ask before a started entry is dropped.
- **Ledger:** the transaction list is TanStack Table **v9** for its order and TanStack Virtual for its rows, over plain list markup that is one shape from phone to desktop. v9 bundles nothing by default: `src/features/transactions/table-features.ts` registers what the table may use, and an API that is missing is a feature that was not registered rather than one v9 removed. Rows are virtualized against the window, measured one by one and keyed by transaction; each is its own grid, so the column widths are declared in `ledger-row.tsx` rather than derived from content. `ledger-rows.tsx` carries a `"use no memo"` that must stay. The Public Report renders its own list.
- **`export const dynamic = "force-dynamic"` on the root layout is load-bearing.** `next build`'s static-generation attempt can execute a page's own data-fetching code *concurrently* with an ancestor layout's `cookies()` call, not strictly after it, so `cookies()` alone doesn't reliably stop a build from opening `data.db`. `force-dynamic` is checked per route segment before any component body runs and cascades to every nested layout/page — don't "simplify" it away. The same goes for turning on `cacheComponents`, which makes this export a compile error and has no config-level replacement; `docs/adr/0003-no-cache-components.md` records the spike and what would have to change first.
- **`loading.tsx` + `notFound()`/`redirect()` in the same segment is a real trap.** A `loading.tsx` makes Next start streaming (committing to a 200 status) before a deeper conditional `notFound()`/`redirect()` call can resolve, so the right UI can render with the wrong HTTP status. `/p/[code]` has no `loading.tsx` for this reason.
- **A Suspense boundary around a lot of markup hides it even when nothing suspends.** React's server renderer outlines a *completed* boundary over 500 bytes once the flushed HTML passes `progressiveChunkSize` (12.8 kB): the content ships inside `<div hidden>` and only an inline `$RC` script reveals it, so its fallback is what paints first. A `<Suspense fallback={null}>` around the whole dashboard shell made every cold open of the installed app paint blank (#197). Wrap only what actually reads suspending data, and give anything visible a real fallback. The dashboard shell has no boundary at all: its one data read, the floating add button, uses `useQuery` and simply is not drawn on a cache miss. The iOS splash screens in `public/splash/` are generated by `node scripts/generate-startup-images.ts` from `src/lib/startup-images.ts`; rerun it when the screen list or the icon changes.
- **Version skew, with no service worker.** `package.json`'s `version` is the one source (release-please bumps it): `next.config.ts` makes it the `deploymentId` (Next hard-reloads instead of client-navigating when the client's ID differs, on every route), a static `X-App-Version` response header, and the client's own built-in copy (`env`). `fetchJson` compares each response's header with that copy and raises a one-way flag in `src/lib/version-skew.ts`; the trigger is TanStack Query's refetch-on-focus (resuming the PWA), so there is no polling and no endpoint. `UpdateWatcher` (dashboard shell only, never `/p/[code]` or `/login`) decides once: reload at once if no `role=dialog`/`alertdialog` outside the toast viewport is mounted, no form field holds typed input (the Manage create forms are inline, not in a sheet) and `isMutating() === 0`, otherwise a persistent "Tải lại" toast — it deliberately does not reload later when the sheet closes. A service worker cache is the usual reason a PWA sticks on an old build; #180 chose online-only and this keeps it that way.
- **Build output:** `.next/standalone` (self-contained `server.js` + a minimal traced `node_modules`) + `.next/static` + `public/` + `drizzle/`. Next's output-file-tracing can miss a deep/computed `require()` path under pnpm's virtual store — hit twice so far (`better-sqlite3`'s prebuilds, `@swc/helpers`), both fixed via an explicit `outputFileTracingIncludes` glob in `next.config.ts`; worth knowing the pattern before a third instance. `TZ=Asia/Ho_Chi_Minh` needs `apk add --no-cache tzdata` on the `node:26-alpine` runner stage — the env var alone silently does nothing.
- **Routes are unchecked strings, and this has bitten three times.** A `fetchJson("/api/...")` path in `query-options.ts`, a `destination:` in `next.config.ts`, and a URL parameter name inside a `page.tsx` are all plain strings that neither `tsc` nor ESLint validates, so each can outlive what it names while every gate stays green — and the failure is quiet (a client-only 404 that SSR hides, a 404 on the main nav tab, a filter that works on the client and not on the server). `src/lib/route-targets.test.ts` asserts the first two resolve to a real `route.ts`/`page.tsx`; the third is handled by naming each parameter once, in `search-params.ts`. Add to those guards rather than around them.
- **A component's rendered output needs a test that renders it.** A status-code smoke test walks past anything that renders but reads as gibberish — Base UI's `Select`, since replaced by the native one, resolves its trigger label from the Root's `items` prop, `itemToStringLabel`, or a `SelectValue` children function, and from *none* of the `<SelectItem>`s below it, so a select once showed a sentinel and then a raw uuid with nothing failing. Vitest runs two projects for this: `.test.ts` is server-side and gets the `react-server` condition (so `server-only` stays silent), `.test.tsx` renders components and must not (that condition makes `react-dom/server` throw on import).
- **Release process:** GitHub Flow. Release-Please creates version bump PRs. Docker images published to GHCR on tagged releases. The runtime image is ~347MB (down from 597MB before the Next.js migration).

## Agent skills

### Issue tracker

GitHub Issues on `fugo101/grimoire`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical roles, each label string equal to its name. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context — `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
