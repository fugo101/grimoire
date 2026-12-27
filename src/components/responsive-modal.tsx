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
import { BOOK_QUERY, useMediaQuery } from "@/hooks/use-media-query";

type ResponsiveModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  trigger?: React.ReactElement;
  /** What to focus on opening; `true` keeps the usual first control. */
  initialFocus?: () => HTMLElement | true;
  children: React.ReactNode;
};

export function ResponsiveModal({
  open,
  onOpenChange,
  title,
  trigger,
  initialFocus,
  children,
}: ResponsiveModalProps) {
  const t = useTranslations("common");
  const isDesktop = useMediaQuery(BOOK_QUERY);

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {trigger && <DialogTrigger render={trigger} />}
        <DialogContent initialFocus={initialFocus}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <div className="-mx-5.5 min-h-0 overflow-y-auto overscroll-contain px-5.5 pb-6">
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
        <DrawerContent initialFocus={initialFocus}>
          <DrawerHeader className="mx-5 mb-4 flex-row items-center justify-between gap-2 border-b p-0 pb-2">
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
            className="mb-[var(--drawer-keyboard-inset,0px)] min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 transition-[margin-bottom] duration-260 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
            data-base-ui-swipe-ignore
          >
            {children}
          </div>
        </DrawerContent>
      </DrawerVirtualKeyboardProvider>
    </Drawer>
  );
}
