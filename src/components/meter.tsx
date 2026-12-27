import { cn } from "@/lib/utils";

/**
 * A quantity as a length of its whole: `ratio` of the track, with no minimum,
 * so what cannot be seen really is that small. Always beside the figure it
 * stands for, which is why it is hidden from assistive technology. One neutral
 * colour throughout: length alone carries the amount.
 */
export function Meter({
  ratio,
  className,
}: {
  ratio: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block h-3 bg-rail forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:outline-1 forced-colors:outline-[GrayText]",
        className
      )}
    >
      <span
        data-meter=""
        className="block h-full bg-bar forced-colors:bg-[CanvasText]"
        style={{ width: `${100 * ratio}%` }}
      />
    </span>
  );
}
