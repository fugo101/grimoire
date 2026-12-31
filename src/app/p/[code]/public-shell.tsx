/**
 * The page a Public Report is read on, and what else its address can show.
 * `data-reader` is for the few parts shared with the app that sit differently
 * here: `in-data-reader:`.
 *
 * No directive: pure markup, safe to render from the segment's server `page.tsx`, its Server
 * Component `not-found.tsx`, and its Client Component `error.tsx` alike.
 */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <main
      data-reader=""
      // Takes the focus when the control that had it goes (`NetworkNotice`).
      tabIndex={-1}
      className="mx-auto min-h-dvh max-w-[73rem] pr-[max(var(--gutter),env(safe-area-inset-right))] pb-[calc(2rem+env(safe-area-inset-bottom))] pl-[max(var(--gutter),env(safe-area-inset-left))] wrap-anywhere outline-none"
    >
      {children}
    </main>
  );
}
