import { useId } from "react";
import { useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/field-error";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  FUNDING_SOURCE_COPY,
  PURPOSE_COPY,
  type DimensionCopy,
} from "@/features/dimensions/dimension-copy";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import type { DimensionOption, PurposeListItem } from "@/lib/types";
import { cn } from "@/lib/utils";

type Errors = ReadonlyArray<{ message: string } | undefined>;

/** Past this many letters a name needs the whole line, not a third of it. */
const LONG_NAME = 21;

const chosen =
  "cursor-pointer select-none data-checked:bg-accent data-checked:font-extrabold data-checked:text-brand data-checked:underline data-checked:underline-offset-[0.2em]";

/**
 * A Purpose with its flower on its own ruled line. The columns come from the
 * form's width, not the window's: the same form is a sheet and a dialog.
 */
const purposeTile =
  "relative flex min-h-11 items-center gap-1.5 px-0.5 py-1 text-sm font-semibold leading-snug wrap-anywhere hover:bg-accent after:absolute after:inset-x-0 after:bottom-0 after:border-b after:border-border forced-colors:border";
const purposeGrid = (options: DimensionOption[], columns: string) =>
  cn(
    "relative grid gap-x-1.5",
    options.some((option) => option.name.length > LONG_NAME)
      ? "grid-cols-1"
      : columns
  );

/**
 * One required choice from one dimension, every option on screen and one tap
 * away: no popup to open, nothing to scroll and close. The person this is for
 * should not have to do more than that to make one choice (#131).
 *
 * A radio group, because that is what it is: an answer can be changed but not
 * taken back, and nothing is chosen until the user answers.
 */
function RequiredChoice({
  copy,
  value,
  onChange,
  errors,
  className,
  isEmpty,
  children,
}: {
  copy: DimensionCopy;
  value: string;
  onChange: (id: string) => void;
  errors: Errors;
  className: string;
  isEmpty: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations(copy.namespace);
  const id = useId();
  const invalid = errors.length > 0;
  return (
    <div>
      <p
        id={id}
        className={cn("text-sm font-bold", invalid && "text-destructive")}
      >
        {t("question")}
      </p>
      <RadioGroup
        aria-labelledby={id}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        // `null`, not "": an empty string is a value no option has, while
        // `null` is Base UI's word for "nothing chosen yet".
        value={value || null}
        onValueChange={(next: string) => onChange(next)}
        className={className}
      >
        {children}
      </RadioGroup>
      {isEmpty && <p className="text-muted-foreground">{t("emptyTitle")}</p>}
      <FieldError id={`${id}-error`} errors={errors} />
    </div>
  );
}

type PickerProps<T> = {
  options: T[];
  /** The chosen option's id, or "" until the user answers. */
  value: string;
  onChange: (id: string) => void;
  errors: Errors;
};

/** What the money was for: a flower and a name on a ruled line. */
export function PurposePicker({
  options,
  ...props
}: PickerProps<PurposeListItem>) {
  return (
    <RequiredChoice
      copy={PURPOSE_COPY}
      isEmpty={options.length === 0}
      className={purposeGrid(
        options,
        "grid-cols-3 @max-[20.5rem]/form:grid-cols-2 @max-[17rem]/form:grid-cols-1 @min-[30rem]/form:grid-cols-4"
      )}
      {...props}
    >
      {options.map((option) => (
        <RadioGroupItem
          key={option.id}
          value={option.id}
          className={cn(
            purposeTile,
            chosen,
            "data-checked:rounded-xl data-checked:shadow-[inset_0_0_0_0.1rem_currentColor] data-checked:after:hidden"
          )}
        >
          <PurposeFlower mark={option.mark} className="size-5.5" />
          <span className="min-w-0">{option.name}</span>
        </RadioGroupItem>
      ))}
    </RequiredChoice>
  );
}

/**
 * Which pot it came from: an outlined pill and no flower, so the second
 * question never looks like more answers to the first.
 */
export function FundingSourcePicker({
  options,
  ...props
}: PickerProps<DimensionOption>) {
  return (
    <RequiredChoice
      copy={FUNDING_SOURCE_COPY}
      isEmpty={options.length === 0}
      className="relative mt-1.5 flex flex-wrap gap-1.5 @min-[24rem]/form:gap-2"
      {...props}
    >
      {options.map((option) => (
        <RadioGroupItem
          key={option.id}
          value={option.id}
          className={cn(
            "flex min-h-11 max-w-full items-center justify-center rounded-[1.375rem] border border-input px-2.5 py-1.5 text-sm leading-snug font-semibold wrap-anywhere hover:bg-accent @max-[20.5rem]/form:px-2 @min-[24rem]/form:px-3.5",
            chosen,
            "data-checked:border-brand data-checked:shadow-[inset_0_0_0_1px_currentColor]"
          )}
        >
          {option.name}
        </RadioGroupItem>
      ))}
    </RequiredChoice>
  );
}

/**
 * Several Purposes: a share link's whole scope (ADR-0002). Each is ticked or
 * it is not, so a scope cannot mean anything but what is ticked.
 */
export function PurposeMultiPicker({
  label,
  options,
  value,
  onChange,
  errors,
}: {
  label: string;
  options: PurposeListItem[];
  value: string[];
  onChange: (ids: string[]) => void;
  errors: Errors;
}) {
  const id = useId();
  const invalid = errors.length > 0;
  return (
    <div
      role="group"
      aria-labelledby={id}
      aria-describedby={invalid ? `${id}-error` : undefined}
    >
      <p
        id={id}
        className={cn("text-sm font-bold", invalid && "text-destructive")}
      >
        {label}
      </p>
      <div
        className={purposeGrid(
          options,
          "grid-cols-2 @max-[19rem]/form:grid-cols-1 @min-[30rem]/form:grid-cols-3"
        )}
      >
        {options.map((option) => (
          <label
            key={option.id}
            className={cn(purposeTile, "cursor-pointer select-none")}
          >
            <Checkbox
              checked={value.includes(option.id)}
              aria-invalid={invalid}
              onCheckedChange={(checked) =>
                onChange(
                  checked
                    ? [...value, option.id]
                    : value.filter((other) => other !== option.id)
                )
              }
            />
            <PurposeFlower mark={option.mark} className="size-5.5" />
            <span className="min-w-0">{option.name}</span>
          </label>
        ))}
      </div>
      <FieldError id={`${id}-error`} errors={errors} />
    </div>
  );
}
