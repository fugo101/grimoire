// Adapted from liqui's Toast (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Toast as BaseToast } from "@base-ui/react/toast";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";

import { cn } from "@/lib/utils";

/**
 * Notices in a column and never a stack: the glass of the front one would have
 * nothing behind it but the card it covers. The gap between them is what makes
 * the material work.
 *
 * The column hangs from the top, where liqui's rises from the bottom: that is
 * where a phone has its navigation and an open sheet its buttons.
 */

/** Outside React, so that a mutation's callback can add to it. */
export const toast = BaseToast.createToastManager();

const TOAST_GLASS = {
  elevated: true,
  radius: 18,
  blur: 1,
  refraction: 130,
  bezel: 26,
} satisfies Partial<LiquiGlassProps>;

/** Vertical gap between toasts. Referenced by the transform and the hover bridge. */
const GAP = "0.75rem";

export function Toast({
  toast,
  glass,
  children,
  className,
  ...props
}: Omit<BaseToast.Root.Props, "className"> & {
  className?: string;
  glass?: Partial<LiquiGlassProps>;
}) {
  return (
    <BaseToast.Root
      data-slot="toast"
      toast={toast}
      swipeDirection={["up", "right"]}
      {...props}
      style={{ "--gap": GAP } as React.CSSProperties}
      className={cn(
        "pointer-events-auto absolute top-0 right-0 left-auto w-full origin-top wrap-anywhere select-none",
        "z-[calc(1000-var(--toast-index))]",
        // Every toast sits below the ones after it: their measured heights
        // (`--toast-offset-y`) plus one gap each.
        "[--offset-y:calc(var(--toast-offset-y)+var(--toast-index)*var(--gap)+var(--toast-swipe-movement-y))]",
        "[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]",
        "transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
        // Dragging has to track the pointer, not ease towards it.
        "data-[swiping]:transition-none",
        "data-[starting-style]:[transform:translateY(-150%)]",
        "data-[limited]:opacity-0",
        "data-[ending-style]:opacity-0",
        "data-[ending-style]:[transform:translateY(-150%)]",
        "data-[ending-style]:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
        "data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
        // Bridges the gap to the toast above, so moving the pointer down the
        // column never leaves the viewport and restarts the dismiss timers.
        "after:absolute after:bottom-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        "focus-visible:shadow-[0_0_0_3.5px_color-mix(in_srgb,var(--lq-accent)_70%,transparent)]",
        className
      )}
      render={<LiquiGlass {...TOAST_GLASS} {...glass} />}
    >
      <BaseToast.Content className="flex items-start gap-3 px-4 py-3.5">
        {children}
      </BaseToast.Content>
    </BaseToast.Root>
  );
}

export function ToastTitle({ className, ...props }: BaseToast.Title.Props) {
  return (
    <BaseToast.Title
      {...props}
      className={cn(
        "text-[0.8125rem] leading-normal font-bold tracking-[-0.005em] text-[var(--lq-text)]",
        className
      )}
    />
  );
}

export function ToastDescription({
  className,
  ...props
}: BaseToast.Description.Props) {
  return (
    <BaseToast.Description
      {...props}
      className={cn(
        "mt-1 text-[0.8125rem] leading-[1.5] text-[var(--lq-text-dim)]",
        className
      )}
    />
  );
}

/**
 * Flat, like every control that lives on a glass surface: a lens here would
 * bend the card it is lying on.
 */
export function ToastAction({ className, ...props }: BaseToast.Action.Props) {
  return (
    <BaseToast.Action
      {...props}
      className={cn(
        "lq-squircle tap relative mt-2.5 inline-flex cursor-default touch-manipulation items-center justify-center px-2.5 py-1.5 [--lq-h:1.6875rem] [--lq-r:8px]",
        "text-xs font-semibold text-[var(--lq-accent)] outline-none",
        "transition-[background-color] duration-150",
        "hover:bg-[color-mix(in_srgb,var(--lq-highlight)_45%,transparent)]",
        "focus-visible:shadow-[0_0_0_3.5px_color-mix(in_srgb,var(--lq-accent)_70%,transparent)]",
        className
      )}
    />
  );
}

const XIcon = (
  <svg viewBox="0 0 12 12" className="size-2.5" fill="none" aria-hidden>
    <path
      d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

export function ToastClose({ className, ...props }: BaseToast.Close.Props) {
  const t = useTranslations("common.toast");
  return (
    <BaseToast.Close
      {...props}
      className={cn(
        "tap relative ml-auto inline-flex size-6 flex-none cursor-default touch-manipulation items-center justify-center rounded-full",
        "text-[var(--lq-text-dim)] transition-[background-color,color] duration-150 outline-none",
        "hover:bg-[color-mix(in_srgb,var(--lq-highlight)_45%,transparent)] hover:text-[var(--lq-text)]",
        "focus-visible:shadow-[0_0_0_3.5px_color-mix(in_srgb,var(--lq-accent)_70%,transparent)]",
        className
      )}
    >
      {XIcon}
      <span className="sr-only">{t("close")}</span>
    </BaseToast.Close>
  );
}

function ToastList({ glass }: { glass?: Partial<LiquiGlassProps> }) {
  const { toasts } = BaseToast.useToastManager();
  return toasts.map((item) => (
    <Toast key={item.id} toast={item} glass={glass}>
      <div className="min-w-0 flex-1">
        <ToastTitle
          className={cn(
            item.type === "error" && "text-[var(--lq-danger-text)]"
          )}
        />
        <ToastDescription />
        {item.actionProps ? <ToastAction /> : null}
      </div>
      <ToastClose />
    </Toast>
  ));
}

/** Wraps the app, and shows what `toast` is given anywhere in it. */
export function Toaster({
  glass,
  children,
}: {
  glass?: Partial<LiquiGlassProps>;
  children: React.ReactNode;
}) {
  const t = useTranslations("common.toast");
  return (
    <BaseToast.Provider toastManager={toast}>
      {children}
      <BaseToast.Portal>
        <BaseToast.Viewport
          data-slot="toast-viewport"
          aria-label={t("region")}
          // On a wide screen, below the row that holds "Thêm giao dịch", which
          // is often the next thing pressed.
          className="pointer-events-none fixed top-[calc(0.75rem+env(safe-area-inset-top))] right-[max(var(--gutter),env(safe-area-inset-right))] z-300 w-[min(22.5rem,100%-2*var(--gutter))] outline-none desk:top-20"
        >
          <ToastList glass={glass} />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}
