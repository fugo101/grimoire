import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/**
 * `isLoading` used to be optional, falling back to useFormStatus() from
 * react-dom. That fallback only produced a value inside a `<form action={...}>`,
 * and the one form relying on it was the logout form, which is now a mutation.
 * Every other call site already passed the flag explicitly.
 *
 * Props are forwarded rather than enumerated: the previous signature accepted
 * only five, so a caller needing `disabled`, `onClick`, `form` or `aria-*` had
 * to reach past this component entirely.
 */
export function SubmitButton({
  children,
  isLoading,
  loadingText,
  disabled,
  variant = "accent",
  ...props
}: React.ComponentProps<typeof Button> & {
  isLoading: boolean;
  /**
   * For a button with no room for a spinner beside its words: the spinner stands
   * in their place, which they keep, and this is read out.
   */
  loadingText?: string;
  /** Required: a default label would be text outside the catalog. */
  children: React.ReactNode;
}) {
  return (
    <Button
      type="submit"
      variant={variant}
      disabled={isLoading || disabled}
      // Whoever pressed it is still on it if the server refuses.
      focusableWhenDisabled={isLoading}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading && loadingText ? (
        <>
          <Spinner className="absolute size-4" aria-label={loadingText} />
          <span className="invisible">{children}</span>
        </>
      ) : (
        <>
          {isLoading && <Spinner className="size-4" />}
          {children}
        </>
      )}
    </Button>
  );
}
