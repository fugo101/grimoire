/**
 * A form's buttons, always in reach at the foot of its sheet or dialog, and
 * why the server refused the last press, which would be out of sight anywhere
 * else in a form taller than its sheet.
 *
 * It brings the space below them itself: a `kind="form"` modal leaves none,
 * since browsers hold a sticky foot above its scroller's padding.
 */
export function SaveBar({
  error,
  children,
}: {
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="sticky bottom-0 z-10 border-t-3 border-double bg-popover pt-3 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+0.5rem))]">
      {error && (
        <p role="alert" className="pb-3 text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="flex items-stretch gap-2.5 *:h-auto *:min-h-12 *:flex-1 *:px-2 *:py-2 *:whitespace-normal">
        {children}
      </div>
    </div>
  );
}
