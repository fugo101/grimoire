// Adapted from liqui's Select (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import * as React from "react";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";

import { FLAT_TINT, OnGlass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * liqui's select trigger with the platform's own <select> lying transparent in
 * it, as its Input holds an <input>. No popup of ours: a phone opens its wheel,
 * which everyone has met before, and nothing is layered over a sheet.
 */
const TRIGGER_GLASS = {
  material: "clear",
  radius: 18,
  blur: 1,
  refraction: 60,
  bezel: 12,
} satisfies Partial<LiquiGlassProps>;

const ChevronIcon = (
  <svg
    viewBox="0 0 10 14"
    className="h-[0.8125rem] w-[0.5625rem]"
    fill="none"
    aria-hidden
  >
    <path
      d="M2 5.5 5 2.5l3 3M2 8.5l3 3 3-3"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function NativeSelect({
  className,
  glass,
  ...props
}: React.ComponentProps<"select"> & { glass?: Partial<LiquiGlassProps> }) {
  const flat = !React.useContext(OnGlass);
  return (
    <LiquiGlass
      {...TRIGGER_GLASS}
      {...glass}
      className={cn(
        "group/select w-fit transition-shadow duration-150",
        "has-[select:focus-visible]:shadow-[0_0_0_3.5px_var(--lq-accent)]",
        "has-[select:disabled]:opacity-50",
        flat && FLAT_TINT,
        className
      )}
      contentClassName="group-hover/select:bg-[color-mix(in_srgb,var(--lq-highlight)_35%,transparent)]"
    >
      <select
        data-slot="native-select"
        {...props}
        // It lies over the surface's `tap`, which could not open it, so on a
        // touch screen it reaches as far out itself. liqui's 10px above and
        // below stand mostly in the line here: a <select> cuts what leaves its
        // line, which is the marks on a "Ầ".
        className="-my-(--reach) block w-full cursor-default appearance-none rounded-[inherit] border-none bg-transparent py-[calc(0.3125rem+var(--reach))] pr-[2.1875rem] pl-4 text-typed leading-[max(1.640625rem,1.6em)] font-medium text-[var(--lq-text)] outline-none"
      />
      <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[var(--lq-text-dim)]">
        {ChevronIcon}
      </span>
    </LiquiGlass>
  );
}

export function NativeSelectOption({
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
