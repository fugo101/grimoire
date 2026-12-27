import { purposeTone } from "@/lib/purpose-tone";
import { cn } from "@/lib/utils";

/**
 * A Purpose's mark: a plain square of its colour, sized by the text it stands
 * beside. Always next to the Purpose's name, never instead of it, so it is
 * hidden from assistive technology. A Funding Source never has one.
 */
export function PurposeMark({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-mark=""
      className={cn(
        "mr-[0.5em] inline-block size-[0.7em] shrink-0 align-[0.045em] forced-color-adjust-none forced-colors:bg-[CanvasText]!",
        className
      )}
      style={{ backgroundColor: purposeTone(id) }}
    />
  );
}
