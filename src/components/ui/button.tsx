import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Every control the same height and the same radius, whatever the screen: a
 * tablet is wide and still touched. `--hit` and `--small` grow on a Public
 * Report (app.css), so no caller sets a size for it.
 *
 * What is chosen or current is filled, edged and heavier, so the state never
 * rests on colour alone. What is unavailable is hollow with a dashed edge.
 */
const buttonVariants = cva(
  "inline-flex min-h-hit max-w-full shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-transparent bg-clip-padding px-[0.8rem] py-1.5 text-small leading-[1.4] font-semibold wrap-anywhere select-none hover:border-current active:outline-2 active:-outline-offset-4 active:outline-current aria-busy:cursor-progress aria-busy:border-solid! aria-busy:bg-secondary! aria-busy:font-semibold! aria-busy:text-brand! aria-pressed:border-current aria-pressed:bg-chosen aria-pressed:font-[675] aria-pressed:text-brand aria-[current=page]:border-current aria-[current=page]:bg-chosen aria-[current=page]:font-[675] aria-[current=page]:text-brand data-disabled:cursor-default data-disabled:border-dashed data-disabled:border-input data-disabled:bg-transparent data-disabled:font-normal data-disabled:text-muted-foreground data-disabled:active:not-focus-visible:outline-0 forced-colors:aria-pressed:outline-3 forced-colors:aria-pressed:-outline-offset-3 forced-colors:aria-pressed:outline-[Highlight] forced-colors:aria-[current=page]:outline-3 forced-colors:aria-[current=page]:-outline-offset-3 forced-colors:aria-[current=page]:outline-[Highlight] forced-colors:data-disabled:text-[GrayText] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        /** The one thing the screen or the sheet is for. */
        default: "bg-primary text-primary-foreground",
        /** Every other button. */
        secondary: "bg-secondary text-brand",
        /** Beside something that already looks like a control. */
        ghost: "bg-transparent text-brand",
        /** Leads to a removal, but does not do it yet. */
        danger: "bg-field text-destructive",
        /** Removes. */
        destructive: "bg-destructive text-destructive-foreground",
      },
      size: {
        default: "",
        icon: "w-hit p-0",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "default",
    },
  }
);

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
