/**
 * A form's buttons, always in reach at the foot of its sheet or dialog. It
 * brings the space below them itself: a `kind="form"` modal leaves none, since
 * browsers hold a sticky foot above its scroller's padding.
 */
export function SaveBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 flex items-stretch gap-2.5 border-t-3 border-double bg-popover pt-3 pb-6 *:h-auto *:min-h-12 *:flex-1 *:px-2 *:py-2 *:whitespace-normal">
      {children}
    </div>
  );
}
