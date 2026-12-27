import { Ornament } from "@/components/ornament";

/**
 * A page that has only one thing to say: the star, a heading, a sentence and
 * what to do next. Shared by app/not-found.tsx, app/error.tsx,
 * app/global-error.tsx and the two of the Public Report. No directive and no
 * hook, so a Server Component (not-found.tsx) and Client Components (error.tsx,
 * global-error.tsx) can all render it directly.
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
    <div className="mx-auto mt-[clamp(2rem,18dvh,12rem)] max-w-[33rem] px-4 text-center text-balance wrap-anywhere">
      <Ornament className="mx-auto mb-4 h-5.5 w-20 text-brand" />
      <h1 className="text-2xl">{title}</h1>
      <p className="mt-3.5 mb-6 text-muted-foreground">{text}</p>
      {children && (
        <div className="flex flex-col items-center gap-2.5">{children}</div>
      )}
    </div>
  );
}
