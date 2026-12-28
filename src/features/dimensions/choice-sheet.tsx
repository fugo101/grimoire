import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import type { DimensionOption } from "@/lib/types";

/**
 * One line to choose in a sheet, pressed when it is the current choice. Clear
 * even there: a filter for each line of a list is more than a phone should do.
 */
export const CHOICE = {
  glass: { material: "clear" },
  className: "w-full",
  contentClassName: "justify-start text-left",
} as const;

/**
 * Every entry of one dimension, and "all", in a sheet that opens at the
 * current choice. Choosing applies at once and closes it.
 */
export function ChoiceSheet({
  title,
  options,
  marked = false,
  value,
  onChange,
  trigger,
  focusAfterChange,
}: {
  title: string;
  options: DimensionOption[];
  /** Purposes carry their mark; Funding Sources never have one. */
  marked?: boolean;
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
      <ul className="flex flex-col gap-apart">
        {[{ id: undefined, name: t("all") }, ...options].map((option) => {
          const isPressed = option.id === value;
          return (
            <li key={option.id ?? ""}>
              <Button
                ref={isPressed ? pressed : undefined}
                aria-pressed={isPressed}
                {...CHOICE}
                onClick={() => choose(option.id)}
              >
                {marked && option.id !== undefined && (
                  <PurposeMark id={option.id} className="mr-0.5" />
                )}
                <span className="min-w-0">{option.name}</span>
                {isPressed && <Check aria-hidden className="ml-auto" />}
              </Button>
            </li>
          );
        })}
      </ul>
    </ResponsiveModal>
  );
}
