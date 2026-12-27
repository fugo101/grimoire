"use client";

import { useFormatters } from "@/hooks/use-formatters";
import { cn } from "@/lib/utils";

/**
 * An amount of money as it is set everywhere: never broken across lines, its
 * digits one under the other. The text is exactly `formatVND`'s.
 */
export function Amount({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const { formatVND } = useFormatters();
  return (
    <span className={cn("tracking-[-0.015em] whitespace-nowrap", className)}>
      {formatVND(value)}
    </span>
  );
}

/**
 * The headline figure, sized by its container so that it always stays on one
 * line: each scale has a size for up to eight digits, for nine, and for more.
 * Needs a `@container` above it.
 */
const HEADLINE = {
  /** The Public Report's total. */
  report: [
    "text-[min(3.5rem,14cqi)]",
    "text-[min(3.25rem,12.8cqi)]",
    "text-[min(3rem,10.6cqi)]",
  ],
  /** Beside the title of Giao dịch. */
  ledger: [
    "text-[min(2.125rem,9cqi)] desk:text-[min(2.75rem,9cqi)]",
    "text-[min(2.125rem,8cqi)] desk:text-[min(2.75rem,8cqi)]",
    "text-[min(2.125rem,7.4cqi)] desk:text-[min(2.75rem,7.2cqi)]",
  ],
  /** Inside the ring; its container is the ring itself. */
  ring: ["text-[9.85cqi]", "text-[8.7cqi]", "text-[7.75cqi]"],
};

export function HeadlineAmount({
  value,
  scale,
  className,
}: {
  value: number;
  scale: keyof typeof HEADLINE;
  className?: string;
}) {
  const size = HEADLINE[scale][value >= 1e9 ? 2 : value >= 1e8 ? 1 : 0];
  return (
    <Amount
      value={value}
      className={cn(
        "block leading-[1.23] font-[715] tracking-[-0.04em]",
        size,
        className
      )}
    />
  );
}
