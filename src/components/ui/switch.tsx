import { Switch as SwitchPrimitive } from "@base-ui/react/switch";

import { cn } from "@/lib/utils";

/**
 * The whole control is the switch: a track with its thumb and, as `children`,
 * the state in words, as tall as any button. The thumb's side says on or off
 * without colour, and both parts stay drawn in forced colours.
 */
function Switch({
  className,
  children,
  ...props
}: Omit<SwitchPrimitive.Root.Props, "className"> & { className?: string }) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      nativeButton
      render={<button type="button" />}
      className={cn(
        "group/switch inline-flex min-h-hit max-w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg border border-transparent bg-field px-2 py-1.5 text-small leading-[1.4] font-semibold wrap-anywhere text-foreground select-none hover:border-current active:outline-2 active:-outline-offset-4 active:outline-current",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="flex w-8 shrink-0 rounded-full border border-input p-0.5 group-data-checked/switch:justify-end group-data-checked/switch:border-brand group-data-checked/switch:bg-brand"
      >
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          className="block size-3 rounded-full bg-muted-foreground forced-colors:bg-[CanvasText]! forced-colors:forced-color-adjust-none data-checked:bg-primary-foreground"
        />
      </span>
      {children}
    </SwitchPrimitive.Root>
  );
}

export { Switch };
