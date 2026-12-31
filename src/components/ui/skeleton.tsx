import { cn } from "@/lib/utils";

/**
 * Where a word or a figure will stand once it is known: a bar as high as its
 * capitals, on its line, so that the line is as tall as it will be. The width
 * is the caller's, in `em`. In a flex or grid box give it a line to stand on, a
 * `<span>`, or it is only as tall as itself; `min-w-0` on that span lets a long
 * bar shrink with very large text.
 *
 * From shadcn, without the pulse: it holds a place and does not ask to be
 * looked at.
 */
export function Skeleton({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        "inline-block h-[0.72em] w-[5em] max-w-full rounded-[0.2em] bg-rail align-baseline forced-color-adjust-none print:hidden forced-colors:bg-[GrayText]",
        className
      )}
      {...props}
    />
  );
}
