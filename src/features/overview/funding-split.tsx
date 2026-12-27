import { Amount } from "@/components/amount";
import type { FundingShare } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Which pots paid for a Purpose, under a heading that says so. A long name
 * takes its own line and leaves the amount at the right edge, where every
 * other amount on the page is. The Funding split is shown to report readers on
 * purpose (ADR-0002).
 */
export function FundingSplit({
  heading,
  parts,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  /** Left out where the control that opened this already says it. */
  heading?: string;
  parts: FundingShare[];
}) {
  return (
    <div
      className={cn("text-small text-muted-foreground", className)}
      {...props}
    >
      {heading && <p className="font-semibold">{heading}</p>}
      <ul>
        {parts.map((part) => (
          <li
            key={part.id}
            className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3.5"
          >
            <span
              className={cn(
                "min-w-0 wrap-anywhere",
                part.name.length > 24 ? "basis-full" : "flex-[1_0_40%]"
              )}
            >
              {part.name}
            </span>
            <Amount value={part.total} className="ml-auto" />
          </li>
        ))}
      </ul>
    </div>
  );
}
