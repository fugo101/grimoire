// Adapted from liqui's Button (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import * as React from "react";
import Link from "next/link";
import { Button as BaseButton } from "@base-ui/react/button";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * One component, two materials, chosen by what the button means.
 *
 * `glass` (the default) is a `LiquiGlass` surface: a <div role="button">, since
 * its layers may not stand inside a <button>. It cannot submit a form, and what
 * composes it (a dialog's trigger or close) needs `buttonRender()`.
 *
 * `accent` and `danger` are a solid fill on a real <button>, which submits.
 */

/**
 * Whether what is drawn here lies on a sheet's or a dialog's glass. If not, it
 * lies on a flat group, where there is nothing to bend: a button is then clear
 * and has `FLAT_TINT`. On a sheet it is liqui's own.
 */
export const OnGlass = React.createContext(false);

/** What makes clear glass visible on white: the accent, as thin as reads. */
export const FLAT_TINT =
  "[&.liqui-glass--clear]:[--lq-tint-deep:color-mix(in_srgb,var(--lq-accent)_10%,transparent)] [&.liqui-glass--clear]:[--lq-tint:color-mix(in_srgb,var(--lq-accent)_16%,transparent)]";

/** Holding a value it is liqui's Toggle when on: the accent, solid. */
const ON =
  "[&.liqui-glass:is([aria-pressed=true],[data-chosen])]:[--lq-text:var(--brand-foreground)] [&.liqui-glass:is([aria-pressed=true],[data-chosen])]:[--lq-tint-deep:var(--lq-accent)] [&.liqui-glass:is([aria-pressed=true],[data-chosen])]:[--lq-tint:var(--lq-accent)]";

/**
 * liqui's measures, in rem so that they follow the reader's text size. `icon`
 * is its square button. `dock` is "+", which ends the phone's bar: a circle as
 * tall as the bar there, and `md` once they stand in the header.
 */
const SIZE = {
  sm: "gap-1.5 px-3.5 py-1.5 text-[0.8125rem] leading-tight",
  md: "gap-[0.4375rem] px-4.5 py-2.5 text-[0.8125rem] leading-tight",
  icon: "size-9 text-[0.8125rem] leading-tight",
  dock: "text-[0.8125rem] leading-tight max-desk:size-14.5 max-desk:rounded-full max-desk:[corner-shape:round] desk:gap-[0.4375rem] desk:px-4.5 desk:py-2.5 @max-[18rem]/dock:size-11.5",
};

const glassButton = cn(
  "group/button tap inline-flex max-w-full shrink-0 cursor-default touch-manipulation outline-none select-none",
  "transition-[transform,box-shadow] duration-150 active:scale-[0.97] data-[pressed]:scale-[0.97]",
  // Busy is not unavailable: whoever pressed it waits on it. One that keeps
  // the focus while unavailable fades its words only, and not its ring.
  "aria-busy:cursor-progress data-disabled:not-aria-busy:cursor-not-allowed",
  "data-disabled:not-aria-busy:not-focus-visible:opacity-50",
  // liqui's 50% is 2.7:1 on white, and less on a sheet over a dimmed page.
  "focus-visible:shadow-[0_0_0_3.5px_var(--lq-accent)]",
  ON
);

/**
 * The hover wash is painted on the content layer, so the content has to fill
 * the surface: `grow` stretches it when the button is stretched.
 */
const glassButtonContentVariants = cva(
  "inline-flex min-w-0 grow items-center justify-center text-center font-medium wrap-anywhere group-hover/button:bg-[color-mix(in_srgb,var(--lq-highlight)_40%,transparent)] group-data-[disabled]/button:bg-transparent group-[[data-disabled]:focus-visible:not([aria-busy])]/button:opacity-50 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: { size: SIZE },
    defaultVariants: { size: "md" },
  }
);

const solidButtonVariants = cva(
  cn(
    "lq-squircle inline-flex max-w-full shrink-0 cursor-default touch-manipulation items-center justify-center select-none",
    "relative tap border-none text-center font-medium wrap-anywhere text-brand-foreground normal-nums",
    "transition-[background-color,transform] duration-150 outline-none",
    "active:scale-[0.97] data-[pressed]:scale-[0.97]",
    "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-[3px]",
    "aria-busy:cursor-progress data-disabled:not-aria-busy:cursor-not-allowed data-disabled:not-aria-busy:opacity-50",
    "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
  ),
  {
    variants: {
      variant: {
        glass: "",
        accent: cn(
          "bg-[var(--lq-accent)]",
          "hover:not-data-disabled:bg-[color-mix(in_srgb,white_14%,var(--lq-accent))]",
          "focus-visible:outline-[var(--lq-accent)]"
        ),
        danger: cn(
          "bg-[var(--lq-danger)]",
          "hover:not-data-disabled:bg-[color-mix(in_srgb,white_14%,var(--lq-danger))]",
          "focus-visible:outline-[var(--lq-danger)]"
        ),
      },
      size: SIZE,
    },
    defaultVariants: { variant: "accent", size: "md" },
  }
);

/** How tall `SIZE` draws a solid button on one line, for its corner. */
const SOLID_HEIGHT = {
  sm: "1.75rem",
  md: "2.25rem",
  icon: "2.25rem",
  dock: "2.25rem",
};

const BUTTON_GLASS = {
  radius: 14,
  blur: 1,
  refraction: 45,
  bezel: 11,
} satisfies Partial<LiquiGlassProps>;

type ButtonStyle = VariantProps<typeof solidButtonVariants> & {
  /**
   * Overrides for the underlying glass surface (radius, refraction, bezel…).
   * A solid variant has no glass to reach: only `radius` applies there.
   */
  glass?: Partial<LiquiGlassProps>;
  /** Padding, alignment and type of the words; `className` is the box's. */
  contentClassName?: string;
  /**
   * As when pressed, for a button that is not a toggle: one that opens a list
   * and shows which of it is chosen.
   */
  chosen?: boolean;
  /** Leads to a removal but does not do it yet: the words say so in red. */
  removes?: boolean;
};

const REMOVES = "[--lq-text:var(--lq-danger-text)]";

/** The glass variant's corner, drawn in CSS: see `lq-squircle` in the kernel. */
const solidCorner = (
  size: ButtonStyle["size"],
  glass?: Partial<LiquiGlassProps>
) =>
  ({
    "--lq-r": `${glass?.radius ?? BUTTON_GLASS.radius}px`,
    "--lq-h": SOLID_HEIGHT[size ?? "md"],
  }) as React.CSSProperties;

export type ButtonProps = Omit<BaseButton.Props, "className" | "style"> &
  ButtonStyle & { className?: string; style?: React.CSSProperties };

export function Button({
  variant = "glass",
  size = "md",
  glass,
  contentClassName,
  chosen = false,
  removes = false,
  className,
  style,
  ...props
}: ButtonProps) {
  const flat = !React.useContext(OnGlass);
  const on = chosen || props["aria-pressed"] === true;
  if (variant !== "glass") {
    return (
      <BaseButton
        data-slot="button"
        {...props}
        style={{ ...solidCorner(size, glass), ...style }}
        className={cn(
          solidButtonVariants({ variant, size }),
          contentClassName,
          className
        )}
      />
    );
  }
  return (
    <BaseButton
      data-slot="button"
      data-chosen={chosen ? "" : undefined}
      {...props}
      style={style}
      nativeButton={false}
      className={cn(
        glassButton,
        flat && FLAT_TINT,
        removes && REMOVES,
        className
      )}
      render={
        <LiquiGlass
          {...BUTTON_GLASS}
          // On, it has no need of what is behind it, and the kernel would
          // thin the accent out for it.
          material={flat || on ? "clear" : "auto"}
          {...glass}
          contentClassName={cn(
            glassButtonContentVariants({ size }),
            contentClassName
          )}
        />
      }
    />
  );
}

/**
 * Hands a button to a Base UI trigger or close as its `render`. Base UI has to
 * be told which material it is: a glass one is not a native button.
 */
export function buttonRender(button: React.ReactElement) {
  const { variant = "glass" } = button.props as ButtonStyle;
  return { render: button, nativeButton: variant !== "glass" };
}

/**
 * A link that looks like a button and stays a link. The surface stands inside
 * the <a>, so the ring goes on it and the press on both.
 */
export function ButtonLink({
  variant = "glass",
  size = "md",
  glass,
  contentClassName,
  className,
  style,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "className" | "style"> &
  Omit<ButtonStyle, "chosen" | "removes"> & {
    className?: string;
    style?: React.CSSProperties;
  }) {
  const flat = !React.useContext(OnGlass);
  if (variant !== "glass") {
    return (
      <Link
        data-slot="button"
        {...props}
        style={{ ...solidCorner(size, glass), ...style }}
        className={cn(
          solidButtonVariants({ variant, size }),
          contentClassName,
          className
        )}
      >
        {children}
      </Link>
    );
  }
  return (
    <Link
      data-slot="button"
      {...props}
      style={style}
      className={cn(
        "group/button tap relative inline-flex max-w-full shrink-0 cursor-default touch-manipulation outline-none select-none",
        "transition-transform duration-150 active:scale-[0.97]",
        className
      )}
    >
      <LiquiGlass
        {...BUTTON_GLASS}
        material={flat ? "clear" : "auto"}
        {...glass}
        className={cn(
          "inline-flex min-w-0 grow transition-shadow duration-150",
          "group-focus-visible/button:shadow-[0_0_0_3.5px_var(--lq-accent)]",
          flat && FLAT_TINT,
          glass?.className
        )}
        contentClassName={cn(
          glassButtonContentVariants({ size }),
          contentClassName
        )}
      >
        {children}
      </LiquiGlass>
    </Link>
  );
}
