import * as React from "react";
import { ChevronDownIcon } from "lucide-react";
import { FIELD } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * The platform's own picker: a phone gives it a wheel, everyone has met it
 * before, and there is no second popup to layer over a sheet.
 */
function NativeSelect({
  className,
  variant = "field",
  ...props
}: Omit<React.ComponentProps<"select">, "size"> & {
  /** `button` where it stands among buttons, as a chart's unit does. */
  variant?: "field" | "button";
}) {
  return (
    <div
      className={cn("relative w-fit text-brand", className)}
      data-slot="native-select-wrapper"
    >
      <select
        data-slot="native-select"
        className={cn(
          FIELD,
          "cursor-pointer appearance-none pr-9 font-semibold text-brand",
          variant === "button" &&
            "border-transparent bg-secondary text-small hover:border-current"
        )}
        {...props}
      />
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-2.5 size-5 -translate-y-1/2"
        aria-hidden="true"
      />
    </div>
  );
}

function NativeSelectOption({
  className,
  ...props
}: React.ComponentProps<"option">) {
  return (
    <option
      data-slot="native-select-option"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

export { NativeSelect, NativeSelectOption };
