// Adapted from liqui's Field (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import { Field as BaseField } from "@base-ui/react/field";

import { cn } from "@/lib/utils";

/**
 * The control inside is `Input`, which is the same surface around the same Base
 * UI element as liqui's FieldControl. The error is `components/field-error.tsx`,
 * which turns a catalog key into words.
 */
export function Field({ className, ...props }: BaseField.Root.Props) {
  return (
    <BaseField.Root
      {...props}
      className={cn("flex flex-col gap-1.5", className)}
    />
  );
}

/** liqui's FieldsetLegend, over a question answered by choosing. */
export const LEGEND =
  "text-[0.8125rem] leading-normal font-bold tracking-[-0.005em] wrap-anywhere text-[var(--lq-text)] normal-nums";

export function FieldLabel({ className, ...props }: BaseField.Label.Props) {
  return (
    <BaseField.Label
      {...props}
      className={cn(
        "text-[0.8125rem] leading-normal font-medium wrap-anywhere text-[var(--lq-text)] normal-nums",
        className
      )}
    />
  );
}
