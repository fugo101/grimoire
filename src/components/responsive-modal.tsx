import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DrawerVirtualKeyboardProvider,
} from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";

type ResponsiveModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  trigger?: React.ReactElement;
  children: React.ReactNode;
};

export function ResponsiveModal({
  open,
  onOpenChange,
  title,
  trigger,
  children,
}: ResponsiveModalProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {trigger && <DialogTrigger render={trigger} />}
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          {children}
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
        <DrawerContent>
          <DrawerHeader className="pb-4">
            <DrawerTitle>{title}</DrawerTitle>
          </DrawerHeader>
          <div
            className="mb-[var(--drawer-keyboard-inset,0px)] min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 transition-[margin-bottom] duration-260 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
            data-base-ui-swipe-ignore
          >
            {children}
          </div>
        </DrawerContent>
      </DrawerVirtualKeyboardProvider>
    </Drawer>
  );
}
