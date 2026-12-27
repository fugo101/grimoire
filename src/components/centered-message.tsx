/**
 * A page that has only one thing to say: a heading, a sentence and what to do
 * next. Shared by app/not-found.tsx, app/error.tsx, app/global-error.tsx and
 * the two of the Public Report. No directive and no hook, so a Server Component
 * (not-found.tsx) and Client Components (error.tsx, global-error.tsx) can all
 * render it directly.
 */
export function CenteredMessage({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  /** What the reader can do about it. */
  children?: React.ReactNode;
}) {
  return (
    <div className="px-gutter in-data-reader:px-0">
      <div className="mx-auto my-[clamp(1rem,10vh,7rem)] max-w-[32rem] panel wrap-anywhere">
        <h1>{title}</h1>
        <p className="mt-3 text-muted-foreground">{text}</p>
        {children && (
          <div className="mt-4 flex flex-wrap gap-2 max-[36rem]:flex-col">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
