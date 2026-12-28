// Adapted from liqui's AlertDialog (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import type { ReactNode } from "react";
import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";

import { OnGlass } from "@/components/ui/button";
import { SHEET_TITLE } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const AlertDialog = BaseAlertDialog.Root;
export const AlertDialogTrigger = BaseAlertDialog.Trigger;
export const AlertDialogClose = BaseAlertDialog.Close;

// macOS draws alerts noticeably rounder than its windows and sheets.
const POPUP_GLASS = {
  elevated: true,
  radius: 26,
  blur: 1,
  refraction: 130,
  bezel: 30,
} satisfies Partial<LiquiGlassProps>;

/**
 * A step above a sheet and with a scrim of its own even inside one, which Base
 * UI leaves out: without it a question over a sheet reads as part of the sheet.
 */
export function AlertDialogContent({
  children,
  glass,
  className,
  ...popupProps
}: Omit<BaseAlertDialog.Popup.Props, "className"> & {
  className?: string;
  glass?: Partial<LiquiGlassProps>;
}) {
  return (
    <BaseAlertDialog.Portal>
      <BaseAlertDialog.Backdrop
        data-slot="alert-dialog-overlay"
        forceRender
        className="fixed inset-0 z-210 bg-[var(--lq-scrim)] backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
      />
      <BaseAlertDialog.Popup
        data-slot="alert-dialog-content"
        {...popupProps}
        className={cn(
          "fixed top-1/2 left-1/2 z-211 w-95 max-w-[calc(100vw-2rem)] -translate-1/2 wrap-anywhere outline-none",
          "transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.2,1.05,0.3,1)]",
          "data-[ending-style]:scale-90 data-[ending-style]:opacity-0 data-[starting-style]:scale-90 data-[starting-style]:opacity-0",
          className
        )}
        render={<LiquiGlass {...POPUP_GLASS} {...glass} />}
      >
        {/* Very large text can make a question taller than a phone. */}
        <div className="max-h-[calc(100dvh-1rem)] overflow-y-auto px-sheet pt-[1.375rem] pb-4.5">
          <OnGlass value={true}>{children}</OnGlass>
        </div>
      </BaseAlertDialog.Popup>
    </BaseAlertDialog.Portal>
  );
}

export function AlertDialogTitle({
  className,
  ...props
}: BaseAlertDialog.Title.Props) {
  return (
    <BaseAlertDialog.Title {...props} className={cn(SHEET_TITLE, className)} />
  );
}

export function AlertDialogDescription({
  className,
  ...props
}: BaseAlertDialog.Description.Props) {
  return (
    <BaseAlertDialog.Description
      {...props}
      className={cn(
        "mt-2 text-[0.8125rem] leading-[1.55] text-[var(--lq-text-dim)]",
        className
      )}
    />
  );
}

export function AlertDialogActions({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 flex flex-wrap justify-end gap-[max(0.625rem,var(--apart))]">
      {children}
    </div>
  );
}
