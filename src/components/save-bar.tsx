import { useLayoutEffect, useRef, useState } from "react";
import { SlowNote } from "@/components/slow-note";
import { cn } from "@/lib/utils";

/**
 * A form in a sheet or dialog is two parts of a column, `SHEET_FORM`: its
 * fields, which scroll, and its buttons, always in reach under them. The
 * buttons lie straight on the sheet's glass, which is why the fields stop above
 * them instead of passing beneath: hiding those would take a solid strip.
 *
 * Where a phone's keyboard or very large text leaves no room for one field above
 * the buttons, the two scroll as one, in the body of the sheet.
 */
export const SHEET_FORM = "flex min-h-0 flex-col";

/** The least height worth scrolling the fields in, in rem: one of them. */
const ONE_FIELD = 4.5;

function useCramped(ref: React.RefObject<HTMLElement | null>) {
  const [isCramped, setIsCramped] = useState(false);
  useLayoutEffect(() => {
    const body = ref.current?.closest("[data-sheet-body]");
    const bar = ref.current?.nextElementSibling;
    if (!body || !bar) return;
    // The body is as tall either way, so this cannot go back and forth.
    const observer = new ResizeObserver(() => {
      const rem = parseFloat(
        getComputedStyle(document.documentElement).fontSize
      );
      setIsCramped(
        body.clientHeight - bar.getBoundingClientRect().height < ONE_FIELD * rem
      );
    });
    observer.observe(body);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [ref]);
  return isCramped;
}

/** Reaches the sheet's edges, so nothing cuts a field's ring. */
export function SheetFields({
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "ref">) {
  const ref = useRef<HTMLDivElement>(null);
  const isCramped = useCramped(ref);
  return (
    <div
      {...props}
      ref={ref}
      className={cn(
        // Base UI adds room for the keyboard to what scrolls around a field. The
        // sheet has been lifted over it already, and the room would push the
        // buttons out, hence the `!`.
        "-mx-sheet px-sheet pt-3.5 pb-4.5!",
        isCramped ? "flex-none" : "overflow-y-auto overscroll-contain",
        className
      )}
    />
  );
}

/**
 * The buttons, and why the server refused the last press, which would be out of
 * sight anywhere else in a form taller than its sheet. It brings the space
 * below them itself.
 */
export function SaveBar({
  error,
  isSaving,
  children,
}: {
  error?: string | null;
  isSaving: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex-none border-t pt-3.5 pb-[calc(var(--sheet-foot)+var(--sheet-safe))]">
      {error && (
        <p
          role="alert"
          className="pb-3.5 text-[0.8125rem] leading-normal font-semibold text-[var(--lq-danger-text)]"
        >
          {error}
        </p>
      )}
      <SlowNote isWaiting={isSaving} className="pb-3.5" />
      {/* One under the other once the words outgrow half a sheet. */}
      <div className="flex flex-wrap items-stretch gap-[max(0.625rem,var(--apart))] *:flex-[1_1_6rem]">
        {children}
      </div>
    </div>
  );
}
