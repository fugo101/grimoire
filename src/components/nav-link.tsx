"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

type Href = ComponentProps<typeof Link>["href"];

/** Whether `href` is the screen being shown, or one above it unless `exact`. */
export function useIsCurrent(href: Href, exact = false) {
  const pathname = usePathname();
  const target = href.toString();
  return pathname === target || (!exact && pathname.startsWith(`${target}/`));
}

/**
 * `next/link` has no `activeProps`/`activeOptions` of its own —
 * `usePathname()` plus a manual comparison is the App Router's answer to
 * what TanStack Router's `Link` did for the dashboard nav and the manage
 * tabs. How the current one looks belongs to the button styles, which answer
 * to `aria-current`.
 */
export function NavLink({
  href,
  exact,
  className,
  ...props
}: ComponentProps<typeof Link> & {
  /** Exact match only — e.g. "/dashboard" must not stay lit on every child. */
  exact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={useIsCurrent(href, exact) ? "page" : undefined}
      className={className}
      {...props}
    />
  );
}
