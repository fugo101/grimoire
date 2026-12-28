import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button, buttonRender } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Dismiss,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHandle,
  DrawerTitle,
  DrawerTrigger,
  DrawerVirtualKeyboardProvider,
} from "@/components/ui/drawer";
import { DIALOG_QUERY, useMediaQuery } from "@/hooks/use-media-query";
import { useOpenState } from "@/hooks/use-open-state";
import { cn } from "@/lib/utils";

/** What closing the sheet around a form would interrupt, if anything. */
type Pending = "entry" | "save" | null;
const PendingContext = createContext<((pending: Pending) => void) | null>(null);

/**
 * For a form in a `ResponsiveModal`: while `unsaved`, a tap beside the sheet,
 * a swipe, Escape and the close button all ask before the entry is dropped.
 * While `saving` they do nothing: "discard" would then be a false promise.
 * Closing it from code, as a form does once saved, never asks.
 */
export function useUnsavedGuard(unsaved: boolean, saving: boolean) {
  const report = useContext(PendingContext);
  const pending = saving ? "save" : unsaved ? "entry" : null;
  useEffect(() => {
    report?.(pending);
    return () => report?.(null);
  }, [report, pending]);
}

/**
 * For a page whose sheets close with a word on a button, as a Public Report's
 * do: its readers should not have to know what a cross means.
 */
export const CloseInWords = createContext(false);

type ResponsiveModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  /**
   * `form` gives a form the room it needs: a taller sheet, and scrolling that
   * stops short of its `SaveBar`.
   */
  kind?: "plain" | "form";
  /** A `Button`. */
  trigger?: React.ReactElement;
  /** What to focus on opening; `true` keeps the usual first control. */
  initialFocus?: () => HTMLElement | true;
  /** What to focus on closing; `true` returns to what opened it. */
  finalFocus?: () => HTMLElement | true;
  children: React.ReactNode;
};

export function ResponsiveModal({
  open,
  onOpenChange,
  title,
  kind = "plain",
  trigger,
  initialFocus,
  finalFocus,
  children,
}: ResponsiveModalProps) {
  const t = useTranslations("common");
  // The shape it opened in is kept until it closes: the two are different
  // trees, so changing over when a phone is turned would empty a form.
  const wide = useMediaQuery(DIALOG_QUERY);
  const [isWide, setIsWide] = useState(wide);
  if (!open && isWide !== wide) setIsWide(wide);
  const isForm = kind === "form";
  const pending = useRef<Pending>(null);
  const reportPending = useCallback((next: Pending) => {
    pending.current = next;
  }, []);
  const [isAsking, setIsAsking] = useOpenState(open, false);

  function handleOpenChange(next: boolean, event: { cancel: () => void }) {
    if (!next && pending.current) {
      event.cancel();
      if (pending.current === "entry") setIsAsking(true);
    } else onOpenChange(next);
  }

  // No taller than the title's line, and the cross liqui's .875rem from the edge.
  const close = useContext(CloseInWords)
    ? buttonRender(
        <Button size="sm" className="-my-0.5 ml-auto">
          {t("close")}
        </Button>
      )
    : {
        render: (
          <Dismiss className="-my-0.5 -mr-2.5 ml-auto">{t("close")}</Dismiss>
        ),
      };
  const header =
    "flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 px-sheet";
  // With very large text the close button moves to a line of its own.
  const heading = "min-w-0 flex-[1_1_6rem]";
  const body = cn(
    "min-h-0 overflow-y-auto overscroll-contain px-sheet",
    isForm
      ? // Its form scrolls inside, down to where that has no room left.
        "flex flex-col *:flex *:min-h-0 *:flex-col"
      : // A finger's 44px of the close button end where the first control's begin.
        "pt-2 pointer-coarse:pt-[max(0.875rem,44px-1.875rem)] pb-[calc(var(--sheet-foot)+var(--sheet-safe))]"
  );
  const content = (
    <PendingContext value={reportPending}>
      {children}
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title={t("unsaved.title")}
        description={t("unsaved.description")}
        cancelLabel={t("unsaved.stay")}
        confirmLabel={t("unsaved.discard")}
        onConfirm={async () => onOpenChange(false)}
      />
    </PendingContext>
  );

  if (isWide) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        {trigger && <DialogTrigger {...buttonRender(trigger)} />}
        <DialogContent initialFocus={initialFocus} finalFocus={finalFocus}>
          <div className={cn(header, "pt-[1.375rem]")}>
            <DialogTitle className={heading}>{title}</DialogTitle>
            <DialogClose {...close} />
          </div>
          <div data-sheet-body="" className={body}>
            {content}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // The body ends above the keyboard. In one step: the glass draws itself anew
  // for every height it is given. See ADR-0007.
  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      {trigger && <DrawerTrigger {...buttonRender(trigger)} />}
      <DrawerVirtualKeyboardProvider>
        <DrawerContent
          initialFocus={initialFocus}
          finalFocus={finalFocus}
          className={cn(isForm && "max-h-[96dvh]")}
        >
          <DrawerHandle />
          <div className={cn(header, "pt-4")}>
            <DrawerTitle className={heading}>{title}</DrawerTitle>
            <DrawerClose {...close} />
          </div>
          <DrawerBody
            className={cn(
              body,
              "mb-[max(0px,var(--drawer-keyboard-inset,0px)-var(--drawer-gap))]"
            )}
            data-sheet-body=""
            data-base-ui-swipe-ignore
          >
            {content}
          </DrawerBody>
        </DrawerContent>
      </DrawerVirtualKeyboardProvider>
    </Drawer>
  );
}
