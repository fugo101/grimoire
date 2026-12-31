import { useRef, type ComponentProps } from "react";
import { ButtonLink } from "@/components/ui/button";
import { showSearch } from "@/hooks/use-url-search";
import { cn } from "@/lib/utils";

/** Two taps closer than this are one, as browsers count them. */
const DOUBLE_TAP_MS = 350;

/**
 * A button to another period of the screen that is open. A real link, so it
 * already works while the page's script is still on its way, and opens in a new
 * tab; once the script is there, only the figures are fetched.
 *
 * Where there is nothing further it stays a link that goes nowhere, and does
 * not become something else, so that a keyboard stepping there keeps its place.
 *
 * `oncePerTap` takes a double tap for one step: a reader of a Public Report who
 * taps twice out of habit must not land two months away.
 */
export function StepLink({
  href,
  disabled = false,
  oncePerTap = false,
  className,
  ...props
}: Omit<ComponentProps<typeof ButtonLink>, "href"> & {
  href: string;
  disabled?: boolean;
  oncePerTap?: boolean;
}) {
  const steppedAt = useRef(-Infinity);
  return (
    <ButtonLink
      {...props}
      href={href as ComponentProps<typeof ButtonLink>["href"]}
      prefetch={false}
      scroll={false}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      onNavigate={(event) => {
        event.preventDefault();
        const now = performance.now();
        if (disabled || (oncePerTap && now - steppedAt.current < DOUBLE_TAP_MS))
          return;
        steppedAt.current = now;
        showSearch(href);
      }}
      className={cn(
        "aria-disabled:cursor-not-allowed aria-disabled:not-focus-visible:opacity-50",
        className
      )}
    />
  );
}
