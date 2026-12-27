import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import type { DimensionOption } from "@/lib/types";

/** One line to choose in a sheet, pressed when it is the current choice. */
export const CHOICE =
  "h-auto min-h-12 w-full shrink justify-start gap-3 px-3 py-2 text-left text-[1.0625rem] wrap-anywhere whitespace-normal aria-pressed:bg-accent aria-pressed:font-bold aria-pressed:text-brand";

/**
 * Every entry of one dimension, and "all", in a sheet that opens at the
 * current choice. Choosing applies at once and closes it.
 */
export function ChoiceSheet({
  title,
  options,
  value,
  onChange,
  trigger,
  focusAfterChange,
}: {
  title: string;
  options: (DimensionOption & { mark?: number })[];
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  trigger: React.ReactElement;
  /** Where to go once a new choice is made, when that is not the trigger. */
  focusAfterChange?: React.RefObject<HTMLElement | null>;
}) {
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);
  const pressed = useRef<HTMLButtonElement>(null);
  const changed = useRef(false);
  const choose = (next: string | undefined) => {
    changed.current = next !== value;
    setOpen(false);
    if (next !== value) onChange(next);
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(next) => {
        changed.current = false;
        setOpen(next);
      }}
      title={title}
      initialFocus={() => {
        pressed.current?.scrollIntoView({ block: "center" });
        return pressed.current ?? true;
      }}
      finalFocus={() => {
        const next = changed.current ? focusAfterChange?.current : null;
        // Already in view beside the filters on a wide screen: stay put.
        if (next && next.getBoundingClientRect().top < 0) {
          next.scrollIntoView({ block: "start" });
        }
        return next ?? true;
      }}
      trigger={trigger}
    >
      <ul className="flex flex-col gap-0.5">
        {[{ id: undefined, name: t("all"), mark: undefined }, ...options].map(
          (option) => {
            const isPressed = option.id === value;
            return (
              <li key={option.id ?? ""}>
                <Button
                  ref={isPressed ? pressed : undefined}
                  variant="ghost"
                  size="lg"
                  aria-pressed={isPressed}
                  className={CHOICE}
                  onClick={() => choose(option.id)}
                >
                  {option.mark !== undefined && (
                    <PurposeFlower mark={option.mark} />
                  )}
                  <span className="min-w-0">{option.name}</span>
                  {isPressed && <Check className="ml-auto" />}
                </Button>
              </li>
            );
          }
        )}
      </ul>
    </ResponsiveModal>
  );
}
