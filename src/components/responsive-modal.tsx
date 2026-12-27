import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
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

type ResponsiveModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  /**
   * `form` gives a form the room it needs: a taller sheet, and scrolling that
   * stops short of its `SaveBar`.
   */
  kind?: "plain" | "form";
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

  // The same words everywhere: the cross alone is not enough on a report.
  const close = (
    <Button size="icon" className="ml-auto reader:w-auto reader:px-4">
      <XIcon aria-hidden className="reader:hidden" />
      <span className="sr-only reader:not-sr-only">{t("close")}</span>
    </Button>
  );
  const header =
    "flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 px-inset";
  // With very large text the close button moves to a line of its own.
  const heading = "min-w-0 flex-[1_1_9rem]";
  const body = cn(
    // The room at the top is the first control's focus outline.
    "min-h-0 overflow-y-auto overscroll-contain px-inset pt-1.5",
    isForm
      ? "scroll-pb-24"
      : "pb-[calc(var(--inset)+env(safe-area-inset-bottom))]"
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
        {trigger && <DialogTrigger render={trigger} />}
        <DialogContent initialFocus={initialFocus} finalFocus={finalFocus}>
          <div className={cn(header, "pt-3 pb-1.5")}>
            <DialogTitle className={heading}>{title}</DialogTitle>
            <DialogClose render={close} />
          </div>
          <div className={body}>{content}</div>
        </DialogContent>
      </Dialog>
    );
  }

  // The inset animates margin-bottom so the scroll body shrinks smoothly.
  // Drawer.VirtualKeyboardProvider writes its own inline padding-bottom on
  // the scroll body to give focused fields room to scroll into view. See ADR-0007.
  return (
    <Drawer open={open} onOpenChange={handleOpenChange} showSwipeHandle>
      {trigger && <DrawerTrigger render={trigger} />}
      <DrawerVirtualKeyboardProvider>
        <DrawerContent
          initialFocus={initialFocus}
          finalFocus={finalFocus}
          className={cn(
            isForm && "data-[swipe-axis=y]:[--drawer-content-max-height:96dvh]"
          )}
        >
          <div className={cn(header, "pt-1.5 pb-1")}>
            <DrawerTitle className={heading}>{title}</DrawerTitle>
            <DrawerClose render={close} />
          </div>
          <div
            className={cn(
              body,
              "mb-[var(--drawer-keyboard-inset,0px)] flex-1 transition-[margin-bottom] duration-260 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
            )}
            data-base-ui-swipe-ignore
          >
            {content}
          </div>
        </DrawerContent>
      </DrawerVirtualKeyboardProvider>
    </Drawer>
  );
}
