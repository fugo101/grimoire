import * as React from "react";

import { cn } from "@/lib/utils";

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "mb-1.5 block leading-[1.4] font-semibold wrap-anywhere",
        className
      )}
      {...props}
    />
  );
}

export { Label };
