import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";

import { cn } from "@/lib/utils";

/**
 * How every place to type or pick in looks. Never under 16px, below which iOS
 * zooms the page on focus.
 */
export const FIELD =
  "min-h-hit w-full min-w-0 rounded-lg border border-input bg-field px-3 py-2 text-[max(1rem,var(--small))] text-foreground placeholder:text-muted-foreground placeholder:opacity-100 hover:border-current disabled:border-dashed disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:inset-ring aria-invalid:inset-ring-destructive";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        FIELD,
        "[&::-webkit-date-and-time-value]:text-left",
        className
      )}
      {...props}
    />
  );
}

export { Input };
