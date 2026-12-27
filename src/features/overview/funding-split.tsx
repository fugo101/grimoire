import { Amount } from "@/components/amount";
import type { FundingShare } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Which pots paid for a Purpose, each dotted across to its amount. */
export function FundingSplit({
  parts,
  className,
  ...props
}: Omit<React.ComponentProps<"ul">, "children"> & { parts: FundingShare[] }) {
  return (
    <ul className={cn("text-muted-foreground", className)} {...props}>
      {parts.map((part) => (
        <li
          key={part.id}
          className="flex items-baseline gap-2 leading-[1.8] @max-[21rem]:flex-wrap @max-[21rem]:gap-y-0"
        >
          <span className="min-w-0 wrap-anywhere">{part.name}</span>
          <span
            aria-hidden
            className="min-w-3.5 flex-1 border-b border-dotted border-muted-foreground"
          />
          <Amount
            value={part.total}
            className="font-sans font-[550] tracking-normal"
          />
        </li>
      ))}
    </ul>
  );
}
