"use client";

import { useFormatters } from "@/hooks/use-formatters";
import { cn } from "@/lib/utils";

/**
 * An amount of money as it is set everywhere: Literata, never broken across
 * lines, with a slightly smaller ₫ that does not compete with the digits. The
 * text content is exactly `formatVND`'s.
 */
export function Amount({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const { formatVND } = useFormatters();
  const text = formatVND(value);
  const unit = text.lastIndexOf(" ");
  return (
    <span
      className={cn(
        "font-figure font-[540] tracking-figure whitespace-nowrap",
        className
      )}
    >
      {text.slice(0, unit + 1)}
      <span className="text-[max(var(--unit-min,0.75rem),0.8em)]">
        {text.slice(unit + 1)}
      </span>
    </span>
  );
}
