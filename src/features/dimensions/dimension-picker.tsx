import { useId } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { FieldError } from "@/components/field-error";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
/** Past this many Purposes the tiles close up, to keep the form in view. */
const MANY = 9;

/**
 * Three equal columns, so a choice stays where the hand has learned to find
 * it. They come from the form's width, not the window's: the same form is a
 * sheet and a dialog.
 */
const grid = (options: DimensionOption[]) =>
  cn(
    "relative grid gap-1.5",
    options.length > MANY && "gap-1",
    options.some((option) => option.name.length > LONG_NAME)
      ? "grid-cols-1"
      : "grid-cols-3 @max-[18rem]/form:grid-cols-2 @max-[14rem]/form:grid-cols-1"
  );

/** Chosen is said three times over: filled, edged and ticked. */
const TILE =
  "relative flex min-h-hit cursor-pointer items-center rounded-lg border border-input bg-field px-2 py-1 text-left text-[0.9375rem] leading-[1.32] font-medium wrap-anywhere select-none hover:border-current data-checked:border-brand data-checked:bg-chosen data-checked:font-[650] data-checked:text-brand data-checked:inset-ring data-checked:inset-ring-brand forced-colors:data-checked:outline-3 forced-colors:data-checked:-outline-offset-3 forced-colors:data-checked:outline-[Highlight] @max-[21rem]/form:px-1.5 @max-[21rem]/form:text-sm";

/** In the corner, so that ticking never moves the name. */
const TICK = "pointer-events-none absolute top-0.5 right-0.5 size-3.5";

const errorEdge = (invalid: boolean) =>
  invalid && "border-l-3 border-destructive pl-2";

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
  centred = false,
  marked = false,
}: PickerProps & {
  copy: DimensionCopy;
  centred?: boolean;
  marked?: boolean;
}) {
  const t = useTranslations(copy.namespace);
  const id = useId();
  const invalid = errors.length > 0;
  return (
    <div className={cn(errorEdge(invalid))}>
      <p
        id={id}
        className={cn(
          "mb-1.5 leading-[1.4] font-semibold",
          invalid && "text-destructive"
        )}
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
        className={grid(options)}
      >
        {options.map((option) => (
          <RadioGroupItem
            key={option.id}
            value={option.id}
            className={cn(
              TILE,
              "group",
              centred && "justify-center text-center"
            )}
          >
            {marked && <PurposeMark id={option.id} className="mr-1.5" />}
            <span className="min-w-0">{option.name}</span>
            <Check
              aria-hidden
              strokeWidth={3}
              className={cn(TICK, "hidden group-data-checked:block")}
            />
          </RadioGroupItem>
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
 * Which pot it came from: centred and without a mark, so the second question
 * never looks like more answers to the first.
 */
export function FundingSourcePicker(props: PickerProps) {
  return <RequiredChoice copy={FUNDING_SOURCE_COPY} centred {...props} />;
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
      className={cn(errorEdge(invalid))}
    >
      <p
        id={id}
        className={cn(
          "mb-1.5 leading-[1.4] font-semibold",
          invalid && "text-destructive"
        )}
      >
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
            <PurposeMark id={option.id} className="mr-1.5" />
            <span className="min-w-0">{option.name}</span>
            <CheckboxPrimitive.Indicator
              render={<Check strokeWidth={3} />}
              className={TICK}
            />
          </CheckboxPrimitive.Root>
        ))}
      </div>
      <FieldError id={`${id}-error`} errors={errors} />
    </div>
  );
}
