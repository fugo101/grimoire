/**
 * The page a Public Report is read on: one step up the dashboard's type scale,
 * since whoever was sent the link did not choose this app. Text here is never
 * set below the 1.0625rem of the wrapper.
 *
 * `reader` is the container the report's own layout answers to. No directive:
 * pure markup, safe to render from the segment's server `page.tsx`, its Server
 * Component `not-found.tsx`, and its Client Component `error.tsx` alike.
 */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="@container/reader mx-auto min-h-dvh w-[min(100%-2rem,68rem)] pt-4.5 pb-12 text-[1.0625rem] wrap-anywhere [--unit-min:1.0625rem] book:pt-7">
      {children}
    </main>
  );
}
