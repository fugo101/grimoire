import { useId, useLayoutEffect, useRef } from "react";
import { FieldError } from "@/components/field-error";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const GROUPING = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

const digitsIn = (text: string) => text.replace(/\D/g, "");
const countDigits = (text: string) => digitsIn(text).length;

/**
 * The amount: the one large figure of the form, grouped as it is typed.
 *
 * VND has no subunit in practice, so this is an integer field that happens to
 * show separators. Kept as `type="text"` with `inputMode="numeric"`: a real
 * `type="number"` would fight the grouping dots, expose spinner arrows nobody
 * wants on a phone, and silently drop the value on some browsers when the text
 * is momentarily unparseable mid-edit.
 *
 * Regrouping rewrites the text under the caret, which browsers answer by
 * moving it to the end. Counting the digits behind it puts it back, so a digit
 * can be corrected in the middle of an amount. Deleting a dot deletes the digit
 * beyond it, since regrouping would only put the dot back.
 */
export function AmountField({
  field,
  label,
  ref,
}: {
  field: {
    name: string;
    state: {
      value: number;
      meta: { errors: ReadonlyArray<{ message: string } | undefined> };
    };
    handleChange: (value: number) => void;
  };
  label: string;
  ref: React.RefObject<HTMLInputElement | null>;
}) {
  const { value, meta } = field.state;
  const text = value ? GROUPING.format(value) : "";
  const invalid = meta.errors.length > 0;
  const id = useId();
  const errorId = `${id}-error`;

  const digitsAfterCaret = useRef<number | null>(null);
  useLayoutEffect(() => {
    const input = ref.current;
    const after = digitsAfterCaret.current;
    digitsAfterCaret.current = null;
    if (!input || after === null) return;
    let caret = text.length;
    while (caret > 0 && countDigits(text.slice(caret)) < after) caret--;
    input.setSelectionRange(caret, caret);
  });

  return (
    <Field invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        ref={ref}
        id={id}
        name={field.name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        value={text}
        onChange={(e) => {
          const { value: typed, selectionStart } = e.target;
          const caret = selectionStart ?? typed.length;
          let before = digitsIn(typed.slice(0, caret));
          let after = digitsIn(typed.slice(caret));
          if (typed.length < text.length && before + after === digitsIn(text)) {
            const { inputType } = e.nativeEvent as InputEvent;
            if (inputType === "deleteContentForward") after = after.slice(1);
            else before = before.slice(0, -1);
          }
          digitsAfterCaret.current = after.length;
          field.handleChange(Number(before + after));
        }}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        end={
          <span aria-hidden className="text-xl">
            ₫
          </span>
        }
        inputClassName="min-h-14.5 py-1 font-[675] tracking-[-0.025em] text-[max(1rem,min(2rem,(100cqi-3.5rem)/(0.64*var(--figure))))]"
        // The figure shrinks before it could run out of the field.
        style={{ "--figure": Math.max(text.length, 1) } as React.CSSProperties}
      />
      <FieldError id={errorId} errors={meta.errors} />
    </Field>
  );
}
