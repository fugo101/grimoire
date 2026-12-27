import { useLayoutEffect, useRef } from "react";
import { FieldError } from "@/components/field-error";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const GROUPING = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

const countDigits = (text: string) => text.replace(/\D/g, "").length;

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
 * can be corrected in the middle of an amount.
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
  const digits = countDigits(text);
  const invalid = meta.errors.length > 0;
  const errorId = `${field.name}-error`;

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
    <div>
      <label
        className={cn(
          "flex items-baseline gap-1.5 border-b border-input pb-1.5 text-sm font-bold transition-[border-color,box-shadow] focus-within:border-brand focus-within:shadow-[0_2px_var(--brand)] forced-colors:focus-within:outline-3",
          invalid &&
            "border-destructive focus-within:border-destructive focus-within:shadow-[0_2px_var(--destructive)]"
        )}
      >
        {label}
        <Input
          ref={ref}
          name={field.name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          value={text}
          onChange={(e) => {
            const { value: typed, selectionStart } = e.target;
            digitsAfterCaret.current = countDigits(
              typed.slice(selectionStart ?? typed.length)
            );
            field.handleChange(Number(typed.replace(/\D/g, "")));
          }}
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          className={cn(
            "flex-1 border-0 py-0 text-right font-figure leading-[1.45] font-[590] tracking-[-0.038em] focus:shadow-none aria-invalid:focus:shadow-none forced-colors:focus:outline-0",
            digits > 9
              ? "text-[max(1rem,min(1.75rem,6cqi))]"
              : digits > 7
                ? "text-[max(1rem,min(2rem,7cqi))]"
                : "text-[min(2.5rem,10.5cqi)]"
          )}
        />
        <span aria-hidden className="font-figure text-2xl font-[560]">
          ₫
        </span>
      </label>
      <FieldError id={errorId} errors={meta.errors} />
    </div>
  );
}
