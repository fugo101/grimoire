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
import { cn } from "@/lib/utils";

/** Tells the modal around a form whether closing it would lose something. */
const UnsavedContext = createContext<((unsaved: boolean) => void) | null>(null);

/**
 * For a form in a `ResponsiveModal`: while `unsaved`, a tap beside the sheet,
 * a swipe, Escape and the close button all ask before the entry is dropped.
 * Closing it from code, as a form does once saved, never asks.
 */
export function useUnsavedGuard(unsaved: boolean) {
  const report = useContext(UnsavedContext);
  useEffect(() => {
    report?.(unsaved);
    return () => report?.(false);
  }, [report, unsaved]);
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
  const isWide = useMediaQuery(DIALOG_QUERY);
  const isForm = kind === "form";
  const unsaved = useRef(false);
  const reportUnsaved = useCallback((next: boolean) => {
    unsaved.current = next;
  }, []);
  const [isAsking, setIsAsking] = useState(false);

  function handleOpenChange(next: boolean, event: { cancel: () => void }) {
    if (!next && unsaved.current) {
      event.cancel();
      setIsAsking(true);
    } else onOpenChange(next);
  }

  // The same words everywhere: the cross alone is not enough on a report.
  const close = (
    <Button size="icon" className="reader:w-auto reader:px-4">
      <XIcon aria-hidden className="reader:hidden" />
      <span className="sr-only reader:not-sr-only">{t("close")}</span>
    </Button>
  );
  const header = "flex shrink-0 items-center justify-between gap-3 px-inset";
  const body = cn(
    "min-h-0 overflow-y-auto overscroll-contain px-inset",
    isForm
      ? "scroll-pb-24 pt-1"
      : "pb-[calc(var(--inset)+env(safe-area-inset-bottom))]"
  );
  const content = (
    <UnsavedContext value={reportUnsaved}>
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
    </UnsavedContext>
  );

  if (isWide) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        {trigger && <DialogTrigger render={trigger} />}
        <DialogContent initialFocus={initialFocus} finalFocus={finalFocus}>
          <div className={cn(header, "py-3")}>
            <DialogTitle className="min-w-0">{title}</DialogTitle>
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
          <div className={cn(header, "pt-1.5 pb-2.5")}>
            <DrawerTitle className="min-w-0">{title}</DrawerTitle>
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
