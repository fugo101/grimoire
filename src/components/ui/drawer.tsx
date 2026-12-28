// Adapted from liqui's Drawer (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import * as React from "react";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";

import { OnGlass } from "@/components/ui/button";
import { SHEET_TITLE } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * Dragging moves the sheet by a transform and its lens is keyed on size, so a
 * swipe never rebuilds the filter. Of liqui's four sides only the bottom one is
 * here. How it lives with an iPhone's keyboard is ADR-0007.
 */
export const Drawer = BaseDrawer.Root;
export const DrawerTrigger = BaseDrawer.Trigger;
export const DrawerClose = BaseDrawer.Close;
export const DrawerVirtualKeyboardProvider = BaseDrawer.VirtualKeyboardProvider;

const SHEET_GLASS = {
  elevated: true,
  radius: 26,
  blur: 1,
  refraction: 150,
  bezel: 34,
} satisfies Partial<LiquiGlassProps>;

export function DrawerContent({
  children,
  glass,
  className,
  ...popupProps
}: Omit<BaseDrawer.Popup.Props, "className"> & {
  className?: string;
  glass?: Partial<LiquiGlassProps>;
}) {
  return (
    <BaseDrawer.Portal>
      <BaseDrawer.Backdrop
        data-slot="drawer-overlay"
        className={cn(
          // The large viewport's height: under Safari's folding toolbar too.
          "fixed inset-0 z-200 h-lvh bg-[var(--lq-scrim)] backdrop-blur-[2px]",
          // The scrim tracks the gesture: swipe the sheet halfway out and the
          // page behind it is already half back.
          "opacity-[calc(1-var(--drawer-swipe-progress))]",
          "transition-[opacity] duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-[swiping]:duration-0",
          "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
        )}
      />
      {/* What the home indicator still asks of the sheet's foot, beyond the gap
          the sheet already leaves under itself. */}
      <BaseDrawer.Viewport
        data-slot="drawer-viewport"
        className="fixed inset-0 z-201 flex items-end justify-center p-(--drawer-gap) [--drawer-gap:0.75rem] [--sheet-foot:1.5rem] [--sheet-safe:max(0px,env(safe-area-inset-bottom)-var(--drawer-gap))]"
      >
        <BaseDrawer.Popup
          data-slot="drawer-popup"
          {...popupProps}
          className={cn(
            "flex touch-auto flex-col overflow-hidden wrap-anywhere outline-none",
            "max-h-[calc(100dvh-6rem)] w-full max-w-[36rem]",
            // `transform` and not `translate`: while a finger is down Base UI
            // writes that one inline, and the two would add up.
            "[transform:translateY(var(--drawer-swipe-movement-y))] data-[ending-style]:[transform:translateY(calc(100%+1rem))] data-[starting-style]:[transform:translateY(calc(100%+1rem))]",
            // Transform only: the lens is keyed on width and height.
            "transition-transform duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
            "data-[swiping]:duration-0 data-[swiping]:select-none",
            className
          )}
          render={
            <LiquiGlass
              {...SHEET_GLASS}
              {...glass}
              contentClassName="flex size-full min-h-0 flex-col overflow-hidden"
            />
          }
        >
          <OnGlass value={true}>{children}</OnGlass>
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </BaseDrawer.Portal>
  );
}

/** The grab bar: flat, since a lens here would be bending the sheet. */
export function DrawerHandle({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      {...props}
      className={cn("flex flex-none justify-center pt-2.5 pb-1", className)}
    >
      <span className="h-1 w-9 rounded-full bg-[color-mix(in_srgb,var(--lq-text)_22%,transparent)]" />
    </div>
  );
}

/** What scrolls between the title and the buttons. */
export function DrawerBody({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <BaseDrawer.Content
      {...props}
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain",
        className
      )}
    />
  );
}

export function DrawerTitle({ className, ...props }: BaseDrawer.Title.Props) {
  return <BaseDrawer.Title {...props} className={cn(SHEET_TITLE, className)} />;
}
