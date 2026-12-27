import { useId } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChoiceSheet } from "@/features/dimensions/choice-sheet";
import type { DimensionCopy } from "@/features/dimensions/dimension-copy";
import type { DimensionOption } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * One question about the report, asked in the words of the dashboard, with its
 * answer on the button below it. A value that names no option is still
 * narrowing the report, so the button says it is unknown and stays lit.
 */
export function PublicFilter({
  copy,
  options,
  value,
  onChange,
  focusAfterChange,
}: {
  copy: DimensionCopy;
  options: (DimensionOption & { mark?: number })[];
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  focusAfterChange: React.RefObject<HTMLElement | null>;
}) {
  const t = useTranslations(copy.namespace);
  const tCommon = useTranslations("common");
  const id = useId();
  const selected = options.find((option) => option.id === value);

  return (
    <div className="mt-4">
      <p id={`${id}-question`} className="font-bold">
        {t("question")}
      </p>
      <ChoiceSheet
        title={t("question")}
        options={options}
        value={value}
        onChange={onChange}
        focusAfterChange={focusAfterChange}
        trigger={
          <Button
            id={`${id}-answer`}
            variant="outline"
            aria-labelledby={`${id}-question ${id}-answer`}
            className={cn(
              "mt-1.5 h-auto min-h-12 w-full justify-between border-input px-3.5 py-2 text-left text-[1.0625rem] wrap-anywhere whitespace-normal text-brand",
              value && "bg-accent font-bold"
            )}
          >
            <span className="min-w-0">
              {value ? (selected?.name ?? t("unknown")) : tCommon("all")}
            </span>
            <ChevronDown aria-hidden className="size-5" />
          </Button>
        }
      />
    </div>
  );
}
