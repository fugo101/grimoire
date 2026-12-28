// Adapted from liqui's Dialog (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";

import { OnGlass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;

const POPUP_GLASS = {
  elevated: true,
  radius: 22,
  blur: 1,
  refraction: 130,
  bezel: 30,
} satisfies Partial<LiquiGlassProps>;

/**
 * Without liqui's padding, `SHEET_PADDING`: a form scrolls between the title and
 * the buttons, so each part has its own.
 */
export function DialogContent({
  children,
  glass,
  className,
  ...popupProps
}: Omit<BaseDialog.Popup.Props, "className"> & {
  className?: string;
  glass?: Partial<LiquiGlassProps>;
}) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        data-slot="dialog-overlay"
        className="fixed inset-0 z-200 bg-[var(--lq-scrim)] backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
      />
      <BaseDialog.Popup
        data-slot="dialog-content"
        {...popupProps}
        className={cn(
          "fixed top-1/2 left-1/2 z-201 flex max-h-[94dvh] w-108 max-w-[calc(100vw-2rem)] -translate-1/2 flex-col wrap-anywhere outline-none",
          "transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.2,1.05,0.3,1)]",
          "data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
          className
        )}
        render={
          <LiquiGlass
            {...POPUP_GLASS}
            {...glass}
            contentClassName="flex min-h-0 flex-col overflow-hidden"
          />
        }
      >
        <OnGlass value={true}>{children}</OnGlass>
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

export const SHEET_TITLE =
  "text-base leading-normal font-bold tracking-[-0.01em] text-[var(--lq-text)]";

export function DialogTitle({ className, ...props }: BaseDialog.Title.Props) {
  return <BaseDialog.Title {...props} className={cn(SHEET_TITLE, className)} />;
}

const XIcon = (
  <svg viewBox="0 0 12 12" className="size-[0.6875rem]" fill="none" aria-hidden>
    <path
      d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * What closes a dialog or a sheet, for the `render` of its Close. Not a glass
 * button: it lies on the sheet's own glass and would refract that.
 */
export function Dismiss({
  className,
  children,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "tap relative inline-flex min-h-7 min-w-7 flex-none cursor-default touch-manipulation items-center justify-center rounded-full text-[0.8125rem]",
        "text-[var(--lq-text-dim)] transition-[background-color,color] duration-150 outline-none",
        "hover:bg-[color-mix(in_srgb,var(--lq-highlight)_45%,transparent)] hover:text-[var(--lq-text)]",
        "focus-visible:shadow-[0_0_0_3.5px_var(--lq-accent)]",
        className
      )}
    >
      {XIcon}
      <span className="sr-only">{children}</span>
    </button>
  );
}
