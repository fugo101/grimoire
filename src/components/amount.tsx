"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useFormatters } from "@/hooks/use-formatters";
import { cn } from "@/lib/utils";

/**
 * An amount of money as it is set everywhere: never broken across lines, its
 * digits one under the other. The text is exactly `formatVND`'s. With very
 * large text on a narrow phone it shrinks to what eleven digits need of the
 * container's width, rather than running off the page. One that is not known
 * yet holds its place.
 */
export function Amount({
  value,
  className,
}: {
  value: number | undefined;
  className?: string;
}) {
  const { formatVND } = useFormatters();
  return (
    <span
      className={cn(
        "text-[min(1em,10.4cqi)] tracking-[-0.015em] whitespace-nowrap tabular-nums",
        className
      )}
    >
      {value === undefined ? (
        <Skeleton className="w-[5.7em]" />
      ) : (
        formatVND(value)
      )}
    </span>
  );
}

/**
 * The headline figure, sized by its container so that it always stays on one
 * line: each scale has a size for up to eight digits, for nine, for ten and for
 * more. Where the container is narrow (large text), the figure has a line of
 * its own and takes more of it. Needs a `@container` above it.
 */
const HEADLINE = {
  /** The Public Report's total. */
  report: [
    "text-[min(3.5rem,14cqi)]",
    "text-[min(3.25rem,12.8cqi)]",
    "text-[min(3rem,10.6cqi)]",
    "text-[min(3rem,9cqi)]",
  ],
  /** Beside the title of Giao dịch. */
  ledger: [
    "text-[min(2.125rem,9cqi)] desk:text-[min(2.75rem,9cqi)] @max-[17rem]:text-[13cqi]",
    "text-[min(2.125rem,8cqi)] desk:text-[min(2.75rem,8cqi)] @max-[17rem]:text-[12cqi]",
    "text-[min(2.125rem,7.2cqi)] desk:text-[min(2.75rem,7.2cqi)] @max-[17rem]:text-[10cqi]",
    "text-[min(2.125rem,7.2cqi)] desk:text-[min(2.75rem,7.2cqi)] @max-[17rem]:text-[9cqi]",
  ],
  /** Inside the ring, or above it when narrow; its container is the ring. */
  ring: [
    "text-[9.85cqi] @max-[17rem]:text-[14cqi]",
    "text-[8.7cqi] @max-[17rem]:text-[12cqi]",
    "text-[7.75cqi] @max-[17rem]:text-[10.5cqi]",
    "text-[7.2cqi] @max-[17rem]:text-[9cqi]",
  ],
};

export function HeadlineAmount({
  value,
  scale,
  className,
}: {
  value: number | undefined;
  scale: keyof typeof HEADLINE;
  className?: string;
}) {
  const step = [1e8, 1e9, 1e10].filter((limit) => (value ?? 0) >= limit).length;
  return (
    <Amount
      value={value}
      className={cn(
        "block font-[715] tracking-[-0.04em]",
        HEADLINE[scale][step],
        // After the size: `cn()` lets a size replace the line height before it.
        "leading-[1.23]",
        className
      )}
    />
  );
}
