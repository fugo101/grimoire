import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-[background-color,box-shadow,color] -outline-offset-2 select-none focus-visible:outline-3 disabled:pointer-events-none disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary font-bold text-primary-foreground outline-offset-2 hover:shadow-[0_0_0_0.15rem_var(--background),0_0_0_0.23rem_var(--primary)]",
        outline:
          "border-input bg-transparent hover:bg-accent active:shadow-[inset_0_0_0_0.1rem_var(--brand)] aria-expanded:bg-accent",
        secondary:
          "bg-secondary text-brand hover:shadow-[inset_0_0_0_0.1rem_var(--border)] active:shadow-[inset_0_0_0_0.1rem_var(--brand)]",
        ghost:
          "hover:bg-accent active:shadow-[inset_0_0_0_0.1rem_var(--brand)] aria-expanded:bg-accent",
        destructive:
          "bg-destructive font-bold text-destructive-foreground outline-destructive outline-offset-2 hover:shadow-[0_0_0_0.15rem_var(--background),0_0_0_0.23rem_var(--destructive)]",
        link: "text-primary underline-offset-4 hover:underline",
      },
      /*
       * 44px everywhere, whatever the width: a tablet is wide and still
       * touched. `xs` and `sm` exist for genuinely dense clusters and are not
       * used in primary flows.
       */
      size: {
        default:
          "h-11 gap-2 px-4 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-5 text-base has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-11 rounded-full",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-12 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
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
