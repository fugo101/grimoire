import { useId } from "react";
import type { ActionError } from "@/i18n/keys";
import { FieldError } from "@/components/field-error";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** What a text field needs of a TanStack Form field, whatever its form. */
type TextFieldApi = {
  name: string;
  state: {
    /** An optional field's input type allows `undefined`; the form never does. */
    value: string | undefined;
    meta: { errors: ReadonlyArray<{ message: string } | undefined> };
  };
  handleBlur: () => void;
  handleChange: (value: string) => void;
};

/** A labelled box to write in, and its error, wired to one form field. */
export function TextField({
  field,
  label,
  refusal,
  onRefusalStale,
  grows = false,
  ...props
}: {
  field: TextFieldApi;
  label: string;
  /** The server's objection to this very value, shown as the field's error. */
  refusal?: ActionError | null;
  /** Called on the next change: the refusal was of the value as it stood. */
  onRefusalStale?: () => void;
  /** Takes another line rather than hide the start of a long text. */
  grows?: boolean;
} & Omit<
  React.ComponentProps<typeof Input>,
  "id" | "name" | "value" | "onChange" | "onBlur"
>) {
  const errors = refusal ? [{ message: refusal.key }] : field.state.meta.errors;
  const invalid = errors.length > 0;
  const change = (value: string) => {
    if (refusal) onRefusalStale?.();
    field.handleChange(value);
  };
  // Not the field's name: the same form can be on the page twice, once to
  // create and once in a sheet to edit.
  const id = useId();
  const errorId = `${id}-error`;
  const control = {
    id,
    name: field.name,
    value: field.state.value ?? "",
    onBlur: field.handleBlur,
    "aria-invalid": invalid,
    "aria-describedby": invalid ? errorId : undefined,
  };
  return (
    <Field invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {grows ? (
        <Input
          {...control}
          render={<textarea rows={1} />}
          autoComplete={props.autoComplete}
          placeholder={props.placeholder}
          // A margin for the padding, which Safari leaves out of the height of
          // a placeholder of more than one line, cutting its foot.
          inputClassName="my-[0.3125rem] field-sizing-content resize-none py-0"
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            // Still one line of text, so Enter saves as it does in any field.
            // Not while Telex is composing a letter, when it ends that instead.
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            if (e.repeat) return;
            e.currentTarget.form?.requestSubmit();
          }}
        />
      ) : (
        <Input
          {...control}
          onChange={(e) => change(e.target.value)}
          {...props}
        />
      )}
      <FieldError id={errorId} errors={errors} />
    </Field>
  );
}
