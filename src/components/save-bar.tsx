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
    <div className="sticky bottom-0 z-10 -mx-inset border-t bg-popover px-inset pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
      {error && (
        <p role="alert" className="pb-2.5 font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="flex items-stretch gap-2 *:flex-1 *:px-1.5">
        {children}
      </div>
    </div>
  );
}
