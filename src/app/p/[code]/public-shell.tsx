/**
 * The page a Public Report is read on. `data-reader` is what turns the whole
 * page, sheets included, one step up in size (app.css): whoever was sent the
 * link did not choose this app, so no text here is under 1.0625rem and no
 * control under 3rem.
 *
 * `reader` is the container the report's own layout answers to. No directive:
 * pure markup, safe to render from the segment's server `page.tsx`, its Server
 * Component `not-found.tsx`, and its Client Component `error.tsx` alike.
 */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <main
      data-reader=""
      className="@container/reader mx-auto min-h-dvh max-w-[73rem] pr-[max(var(--gutter),env(safe-area-inset-right))] pb-[calc(2rem+env(safe-area-inset-bottom))] pl-[max(var(--gutter),env(safe-area-inset-left))] wrap-anywhere"
    >
      {children}
    </main>
  );
}
