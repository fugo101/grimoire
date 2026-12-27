"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { NavLink } from "@/components/nav-link";
import { PreferencesMenu } from "@/components/preferences-menu";
import { UpdateWatcher } from "@/features/app-update/update-watcher";
import { AddTransactionButton } from "@/features/transactions/add-transaction-button";
import { buttonVariants } from "@/components/ui/button";
import { useErrorToast } from "@/hooks/use-error-toast";
import { cn } from "@/lib/utils";
import { logout } from "@/server/auth.actions";

const NAV: {
  href: "/dashboard" | "/dashboard/transactions" | "/dashboard/manage";
  /** Under `dashboard.nav` in the catalog. */
  label: "overview" | "transactions" | "manage";
  /**
   * "/dashboard" must match exactly or it stays highlighted on every child
   * route. "/dashboard/manage" must NOT, so it stays highlighted while on
   * .../purposes, .../funding-sources or .../links.
   */
  exact?: boolean;
}[] = [
  { href: "/dashboard", label: "overview", exact: true },
  { href: "/dashboard/transactions", label: "transactions" },
  { href: "/dashboard/manage", label: "manage" },
];

/**
 * One set of markup in two shapes, both by CSS: a title row and a bottom bar
 * on a phone, one row at the top from `desk` up. Not `useMediaQuery` — its
 * `getServerSnapshot` returns false, so it would SSR the phone's navigation
 * everywhere and visibly jump on hydration. The three screens are words, with
 * no icons to learn.
 *
 * The bottom bar is opaque and the header scrolls away with the page: nothing
 * translucent moves over the figures.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const queryClient = useQueryClient();
  const showErrorToast = useErrorToast();

  /**
   * `logout` returns a plain `{success: true}` rather than throwing a
   * redirect (Next Server Actions can't be relied on to survive a thrown
   * redirect the way TanStack Router's client-side one did) — the shell does
   * the navigation itself once the action resolves. `removeQueries()` evicts
   * the whole client cache (not just `invalidate` — there is no `["session"]`
   * query left to invalidate, auth state lives only in the cookie now), then
   * a real navigation plus `refresh()` clears the App Router's own cached RSC
   * payload for `/dashboard`, which could otherwise reappear on Back.
   */
  const signOut = useMutation({
    mutationFn: () => logout(),
    onSuccess: () => {
      queryClient.removeQueries();
      router.replace("/login");
      router.refresh();
    },
    onError: () => showErrorToast(),
  });

  return (
    <div
      data-app-shell
      className="mx-auto min-h-dvh max-w-[73rem] pr-[max(var(--gutter),env(safe-area-inset-right))] pl-[max(var(--gutter),env(safe-area-inset-left))]"
    >
      <UpdateWatcher />
      <a
        href="#main"
        className="sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:rounded-lg focus:bg-secondary focus:p-3 focus:font-semibold focus:text-brand"
      >
        {t("skipToContent")}
      </a>

      <header className="flex items-center gap-3 py-1 max-desk:justify-between desk:py-4 print:hidden">
        <Link
          href="/dashboard"
          translate="no"
          className="flex min-h-hit items-center rounded-lg text-xl font-[735] tracking-[-0.04em] desk:text-[1.375rem]"
        >
          Grimoire
        </Link>

        <nav
          aria-label={t("nav.label")}
          className="max-desk:@container/nav max-desk:fixed max-desk:inset-x-0 max-desk:bottom-0 max-desk:z-40 max-desk:border-t max-desk:bg-card desk:mr-auto"
        >
          {/* Three equal columns, where large text leaves no room for a row. */}
          <ul className="flex gap-1 max-desk:pt-2 max-desk:pr-[calc(4.25rem+env(safe-area-inset-right))] max-desk:pb-[calc(0.5rem+env(safe-area-inset-bottom))] max-desk:pl-[max(0.4rem,env(safe-area-inset-left))] @max-[15rem]/nav:grid @max-[15rem]/nav:grid-cols-3 @max-[15rem]/nav:gap-0 @max-[15rem]/nav:pr-[calc(3.8rem+env(safe-area-inset-right))] @max-[15rem]/nav:pl-0.5">
            {NAV.map(({ href, label, exact }) => (
              <li key={href} className="flex max-desk:flex-auto">
                <NavLink
                  href={href}
                  exact={exact}
                  className={cn(
                    buttonVariants({ variant: "ghost" }),
                    "text-[clamp(0.8125rem,3.6vw,0.9375rem)] font-[520] text-muted-foreground max-desk:w-full max-desk:px-0.5 desk:text-small @max-[15rem]/nav:px-0 @max-[15rem]/nav:text-center @max-[15rem]/nav:text-[0.8125rem] @max-[15rem]/nav:leading-[1.23] @max-[11rem]/nav:text-[0.7rem]"
                  )}
                >
                  {t(`nav.${label}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <AddTransactionButton />

        <PreferencesMenu
          onSignOut={() => signOut.mutateAsync().catch(() => {})}
          className="bg-card"
        />
      </header>

      {/* The bottom padding clears the phone's bar. */}
      <main
        id="main"
        tabIndex={-1}
        className="pb-8 outline-none max-desk:pb-[calc(6rem+env(safe-area-inset-bottom))]"
      >
        {children}
      </main>
    </div>
  );
}
