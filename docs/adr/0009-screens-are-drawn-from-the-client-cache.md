# Screens inside the app are drawn from the client's query cache

Date: 2026-12-31

## Status

Accepted.

## Context

Every step inside the app waited for the server: a tab, a month or a filter, seen before or not. A page read its figures on the server, and the App Router keeps no dynamic page for a second visit, so a tab went through an empty screen and a loading box although TanStack Query still held everything on it.

One rule limits what may be done about that. Right after the owner saves, a figure from before the save must never look like the current one. Only the query cache knows which figures a save has made wrong; the router's cache does not.

## Decision

- **The router keeps screens, the query cache keeps figures.** A dashboard page reads its figures only when the browser loads it (`isPageLoad()`, from `Sec-Fetch-Dest: document`). What the router fetches carries none, so the tabs are prefetched in full and kept for an hour (`staleTimes.static`), and a tap needs no request.
- **The URL drives the queries.** A month or filter changes with `history.pushState`, which Next follows without asking for the page again. The view reads the URL through the same `read*Search` parsers as its page.
- **`useScreenQuery` is the one way a screen reads its figures**, in the app and on a Public Report. It shows what the cache has at once, and says when that is not to be read as current: another month's figures, or those a save has invalidated. They then stand in the colour of context, and after 0.3 s the words above them say so. When the next ones cannot be fetched, the last ones stay, marked, with a notice and a way to ask again.
- **A Public Report always asks again** and marks its figures until the answer is there. Its reader has no way to know that something changed.
- **The months next to the one shown are fetched ahead** on Tổng quan, and so are the figures each tab opens with once the app is open (`usePrefetchScreens`).
- **Private reads renew the session**, as page requests do (ADR-0008). A tab that is kept makes no request for up to an hour, so they may be all the proxy sees of someone using the app.

## Considered options

- **`staleTimes.dynamic`**, letting the router keep pages with their figures. It showed the old total after a save.
- **Full prefetch of pages as they were.** As fast, and wrong for the same reason, for up to five minutes.
- **Cache Components.** Still ruled out by ADR-0003.
- **A spinner that comes sooner.** It explains the wait instead of removing it.

## Consequences

- A page under `/dashboard` must not read figures outside `isPageLoad()`: they would be kept for an hour and be shown after they changed. `page-session.test.ts` runs every page both ways.
- A page hands its figures over through `<PageFigures>`, which never replaces any the client has. The router mounts a kept page again with the figures it was loaded with, and TanStack Query's own boundary would tell old from new by comparing two clocks.
- Every write calls `markOutdated()` and never `invalidateQueries` alone: a read from before the write, still on its way, would otherwise arrive after it and pass for current.
- A screen reached before its figures shows its own shape with bars in their places, so a view has to render without data. There is no `loading.tsx` under `/dashboard`.
- Figures changed on another device show for a moment before they are refreshed, once they are more than a minute old, and are not marked: the app has no way to know.
- Nothing is dropped from the query cache until the page is reloaded or the owner signs out. The router keeps the figures a page was loaded with, and they would fill the gap.
- A browser that sends no `Sec-Fetch-Dest` gets every screen without figures at first, and then asks for them.
