import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";

import { cn } from "@/lib/utils";

/**
 * Written on a ruled line rather than in a box. The line is the field's
 * outline, so it uses `--input` (over 3:1), and doubles in the brand on focus.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "min-h-11 w-full min-w-0 rounded-none border-0 border-b border-input bg-transparent py-1.5 text-base caret-brand transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground placeholder:opacity-100 focus:border-brand focus:shadow-[0_2px_var(--brand)] disabled:opacity-60 aria-invalid:border-destructive aria-invalid:focus:shadow-[0_2px_var(--destructive)] forced-colors:focus:outline-3 [&::-webkit-date-and-time-value]:text-left",
        className
      )}
      {...props}
    />
  );
}

export { Input };
