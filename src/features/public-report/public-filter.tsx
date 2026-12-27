import { useId } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChoiceSheet } from "@/features/dimensions/choice-sheet";
import type { DimensionCopy } from "@/features/dimensions/dimension-copy";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import type { DimensionOption } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * One question about the report, asked in the words of the dashboard, with its
 * answer on the button beside it. A value that names no option is still
 * narrowing the report, so the button says it is unknown and stays lit.
 */
export function PublicFilter({
  copy,
  options,
  marked = false,
  value,
  onChange,
  focusAfterChange,
}: {
  copy: DimensionCopy;
  options: DimensionOption[];
  /** Purposes carry their mark; Funding Sources never have one. */
  marked?: boolean;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  focusAfterChange: React.RefObject<HTMLElement | null>;
}) {
  const t = useTranslations(copy.namespace);
  const tCommon = useTranslations("common");
  const id = useId();
  const selected = options.find((option) => option.id === value);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 first:border-0 first:pt-0">
      <p id={`${id}-question`} className="font-medium">
        {t("question")}
      </p>
      <ChoiceSheet
        title={t("question")}
        options={options}
        marked={marked}
        value={value}
        onChange={onChange}
        focusAfterChange={focusAfterChange}
        trigger={
          <Button
            id={`${id}-answer`}
            aria-labelledby={`${id}-question ${id}-answer`}
            className={cn(
              "ml-auto text-left",
              value && "border-current bg-chosen font-[675]"
            )}
          >
            <span className="min-w-0">
              {marked && selected && <PurposeMark id={selected.id} />}
              {value ? (selected?.name ?? t("unknown")) : tCommon("all")}
            </span>
            <ChevronDown aria-hidden />
          </Button>
        }
      />
    </div>
  );
}
