import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DrawerVirtualKeyboardProvider,
} from "@/components/ui/drawer";
import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BOOK_QUERY, useMediaQuery } from "@/hooks/use-media-query";

type ResponsiveModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /**
   * `form` gives a form the room it needs: a wider dialog, a taller sheet, and
   * scrolling that stops short of its `SaveBar`.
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
  const isDesktop = useMediaQuery(BOOK_QUERY);
  const isForm = kind === "form";

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {trigger && <DialogTrigger render={trigger} />}
        <DialogContent
          initialFocus={initialFocus}
          finalFocus={finalFocus}
          className={cn(
            isForm && "max-h-[94dvh] max-w-[min(36rem,calc(100%-2rem))] gap-1"
          )}
        >
          <DialogHeader className={cn(isForm && "border-0")}>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <div
            className={cn(
              "-mx-5.5 min-h-0 overflow-y-auto overscroll-contain px-5.5",
              isForm ? "scroll-pb-24 pt-1.5" : "pb-6"
            )}
          >
            {children}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // The inset animates margin-bottom so the scroll body shrinks smoothly.
  // Drawer.VirtualKeyboardProvider writes its own inline padding-bottom on
  // the scroll body to give focused fields room to scroll into view. See ADR-0007.
  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      {trigger && <DrawerTrigger render={trigger} />}
      <DrawerVirtualKeyboardProvider>
        <DrawerContent
          initialFocus={initialFocus}
          finalFocus={finalFocus}
          className={cn(
            isForm && "data-[swipe-axis=y]:[--drawer-content-max-height:96dvh]"
          )}
        >
          <DrawerHeader
            className={cn(
              "mx-5 flex-row items-center justify-between gap-2 p-0",
              isForm ? "mx-4 max-[23rem]:mx-3" : "mb-4 border-b pb-2"
            )}
          >
            <DrawerTitle className="min-w-0 wrap-anywhere">{title}</DrawerTitle>
            <DrawerClose
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("close")}
                  className="-mr-2 text-muted-foreground"
                />
              }
            >
              <XIcon />
            </DrawerClose>
          </DrawerHeader>
          <div
            className={cn(
              "mb-[var(--drawer-keyboard-inset,0px)] min-h-0 flex-1 overflow-y-auto overscroll-contain transition-[margin-bottom] duration-260 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
              isForm ? "scroll-pb-24 px-4 pt-1.5 max-[23rem]:px-3" : "px-5 pb-6"
            )}
            data-base-ui-swipe-ignore
          >
            {children}
          </div>
        </DrawerContent>
      </DrawerVirtualKeyboardProvider>
    </Drawer>
  );
}
