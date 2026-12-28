// Adapted from liqui's Radio Group and Toggle (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";

import { cn } from "@/lib/utils";

/**
 * liqui's flat control: it carries a value, so it is a solid fill and never
 * glass. `--lq-control` with a hairline at rest, `--lq-accent` when it is on.
 * Drawn at the size of its Toggle, because here the whole tile is the radio or
 * the tick box, and not a dot beside the words.
 */
export const CHOICE_TILE = cn(
  "relative tap flex cursor-default touch-manipulation items-center lq-squircle px-4.5 py-2.5 text-left text-[0.8125rem] leading-tight font-medium wrap-anywhere normal-nums select-none [--lq-h:2.25rem] [--lq-r:14px]",
  "border-none text-[var(--lq-text)] outline-none",
  "transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.97]",
  "bg-[var(--lq-control)] shadow-[inset_0_0_0_1px_var(--lq-control-rim)]",
  "hover:not-data-disabled:not-data-checked:bg-[color-mix(in_srgb,white_35%,var(--lq-control))]",
  "data-[checked]:bg-[var(--lq-accent)] data-[checked]:text-brand-foreground data-[checked]:shadow-none",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-[3px]",
  "focus-visible:outline-[var(--lq-accent)]",
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
);

export function RadioGroup({ className, ...props }: BaseRadioGroup.Props) {
  return (
    <BaseRadioGroup
      {...props}
      className={cn("flex flex-col gap-3", className)}
    />
  );
}

/** One choice, whose tile is itself the radio. */
export function RadioTile({ className, ...props }: BaseRadio.Root.Props) {
  return <BaseRadio.Root {...props} className={cn(CHOICE_TILE, className)} />;
}
