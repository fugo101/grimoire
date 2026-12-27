import { useId } from "react";
import { FieldError } from "@/components/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

/** A labelled line to write on, and its error, wired to one form field. */
export function TextField({
  field,
  label,
  ...props
}: {
  field: TextFieldApi;
  label: string;
} & Omit<
  React.ComponentProps<typeof Input>,
  "id" | "name" | "value" | "onChange" | "onBlur"
>) {
  const invalid = field.state.meta.errors.length > 0;
  // Not the field's name: the same form can be on the page twice, once to
  // create and once in a sheet to edit.
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={field.name}
        value={field.state.value ?? ""}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        {...props}
      />
      <FieldError id={errorId} errors={field.state.meta.errors} />
    </div>
  );
}
