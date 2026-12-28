import { useId } from "react";
import { useTranslations } from "next-intl";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { FieldError } from "@/components/field-error";
import { LEGEND } from "@/components/ui/field";
import {
  CHOICE_TILE,
  RadioGroup,
  RadioTile,
} from "@/components/ui/radio-group";
import {
  FUNDING_SOURCE_COPY,
  PURPOSE_COPY,
  type DimensionCopy,
} from "@/features/dimensions/dimension-copy";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import type { DimensionOption } from "@/lib/types";
import { cn } from "@/lib/utils";

type Errors = ReadonlyArray<{ message: string } | undefined>;

/** Past this many letters a name needs the whole line, not a third of it. */
const LONG_NAME = 21;

/**
 * Three equal columns, so a choice stays where the hand has learned to find
 * it. They come from the form's width, not the window's: the same form is a
 * sheet and a dialog.
 */
const grid = (options: DimensionOption[]) =>
  cn(
    "relative grid gap-apart",
    options.some((option) => option.name.length > LONG_NAME)
      ? "grid-cols-1"
      : "grid-cols-3 @max-[17rem]/form:grid-cols-2 @max-[14rem]/form:grid-cols-1"
  );

const TILE = cn(
  CHOICE_TILE,
  "group/tile justify-center text-center",
  // Thirds of a phone leave liqui's padding no room for the words.
  "@max-[25rem]/form:px-1.5"
);

/** On a chosen tile, outlined to stand off the accent. */
const MARK =
  "mr-1.5 group-data-checked/tile:outline-2 group-data-checked/tile:outline-current";

/** What is wrong is said under it in red; the question itself stays legible. */
const question = (invalid: boolean) =>
  cn("flex flex-col gap-1.5", invalid && "border-l-3 border-destructive pl-2");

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
  options,
  value,
  onChange,
  errors,
  marked = false,
}: PickerProps & {
  copy: DimensionCopy;
  marked?: boolean;
}) {
  const t = useTranslations(copy.namespace);
  const id = useId();
  const invalid = errors.length > 0;
  return (
    <div className={question(invalid)}>
      <p id={id} className={LEGEND}>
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
        className={grid(options)}
      >
        {options.map((option) => (
          <RadioTile key={option.id} value={option.id} className={TILE}>
            {marked && <PurposeMark id={option.id} className={MARK} />}
            <span className="min-w-0">{option.name}</span>
          </RadioTile>
        ))}
      </RadioGroup>
      {options.length === 0 && (
        <p className="text-muted-foreground">{t("emptyTitle")}</p>
      )}
      <FieldError id={`${id}-error`} errors={errors} />
    </div>
  );
}

type PickerProps = {
  options: DimensionOption[];
  /** The chosen option's id, or "" until the user answers. */
  value: string;
  onChange: (id: string) => void;
  errors: Errors;
};

/** What the money was for: a mark and a name. */
export function PurposePicker(props: PickerProps) {
  return <RequiredChoice copy={PURPOSE_COPY} marked {...props} />;
}

/**
 * Which pot it came from: without a mark, so the second question never looks
 * like more answers to the first.
 */
export function FundingSourcePicker(props: PickerProps) {
  return <RequiredChoice copy={FUNDING_SOURCE_COPY} {...props} />;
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
  options: DimensionOption[];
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
      className={question(invalid)}
    >
      <p id={id} className={LEGEND}>
        {label}
      </p>
      <div className={grid(options)}>
        {options.map((option) => (
          <CheckboxPrimitive.Root
            key={option.id}
            data-slot="checkbox"
            nativeButton
            render={<button type="button" />}
            checked={value.includes(option.id)}
            aria-invalid={invalid}
            onCheckedChange={(checked) =>
              onChange(
                checked
                  ? [...value, option.id]
                  : value.filter((other) => other !== option.id)
              )
            }
            className={TILE}
          >
            <PurposeMark id={option.id} className={MARK} />
            <span className="min-w-0">{option.name}</span>
          </CheckboxPrimitive.Root>
        ))}
      </div>
      <FieldError id={`${id}-error`} errors={errors} />
    </div>
  );
}
