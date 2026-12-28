// Adapted from liqui's Input (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import * as React from "react";
import { Input as BaseInput } from "@base-ui/react/input";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";

import { cn } from "@/lib/utils";

/**
 * A transparent <input> inside a glass surface: it cannot be the glass itself,
 * having no place for the layers. So the rings are on the surface, which looks
 * at the state of its child.
 *
 * Clear, for the same reason as a button's: it lies on a plain group.
 */
const CONTROL_GLASS = {
  material: "clear",
  radius: 9,
  blur: 1,
  refraction: 60,
  bezel: 12,
} satisfies Partial<LiquiGlassProps>;

/** A field's surface, for whatever native control stands in it. */
export const FIELD_SURFACE = cn(
  "tap w-full transition-shadow duration-150",
  // White on white, a field would have no edge: liqui's own hairline of a flat
  // control, in a colour that is 3:1.
  "shadow-[0_0_0_1px_var(--lq-control-rim)]",
  "has-[[data-control][aria-invalid=true]]:shadow-[0_0_0_2px_color-mix(in_srgb,var(--lq-danger)_80%,transparent)]",
  "has-[[data-control]:focus-visible]:shadow-[0_0_0_3.5px_var(--lq-accent)]",
  "has-[[data-control]:disabled]:opacity-55"
);

export interface InputProps extends Omit<BaseInput.Props, "className"> {
  /** Overrides for the underlying glass surface (radius, refraction, bezel…). */
  glass?: Partial<LiquiGlassProps>;
  /** Lands on the surface, which is the box you can see. */
  className?: string;
  /** Content before the input, on the same surface. */
  start?: React.ReactNode;
  /** Content after the input: a unit, a currency mark. */
  end?: React.ReactNode;
  /** Classes for the <input> itself. */
  inputClassName?: string;
}

export function Input({
  glass,
  className,
  inputClassName,
  start,
  end,
  ...props
}: InputProps) {
  return (
    <LiquiGlass
      {...CONTROL_GLASS}
      {...glass}
      className={cn(FIELD_SURFACE, className)}
      // A tap anywhere on the box writes in it, not only one on its line.
      onClick={(event) => {
        const input =
          event.currentTarget.querySelector<HTMLElement>("[data-control]");
        if (event.target !== input) input?.focus();
      }}
      contentClassName="flex w-full items-center gap-2 px-3 text-typed text-[var(--lq-text-dim)]"
    >
      {start ? (
        <span className="flex flex-none items-center">{start}</span>
      ) : null}
      <BaseInput
        data-slot="input"
        data-control=""
        {...props}
        className={cn(
          // liqui's 9px and 18px of line, shared out anew: an <input> cuts what
          // leaves its line, and an "Ẫ" is taller than that.
          "w-full min-w-0 flex-1 border-none bg-transparent py-[0.3125rem] font-[inherit] text-typed leading-[max(1.625rem,1.6em)] text-[var(--lq-text)] outline-none",
          // Apart from an entry by colour and, where that is bold, by weight.
          "placeholder:font-normal placeholder:text-[var(--placeholder)] placeholder:opacity-100",
          "data-[disabled]:cursor-not-allowed",
          "[&::-webkit-date-and-time-value]:text-left",
          inputClassName
        )}
      />
      {end ? <span className="flex flex-none items-center">{end}</span> : null}
    </LiquiGlass>
  );
}
