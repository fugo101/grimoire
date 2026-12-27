"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, ReceiptText, Settings2 } from "lucide-react";
import { Logo } from "@/components/logo";
import { NavLink } from "@/components/nav-link";
import { PreferencesMenu } from "@/components/preferences-menu";
import { UpdateWatcher } from "@/features/app-update/update-watcher";
import { AddTransactionButton } from "@/features/transactions/add-transaction-button";
import { useThemePreference } from "@/app/theme-context";
import { useErrorToast } from "@/hooks/use-error-toast";
import { logout } from "@/server/auth.actions";

const NAV: {
  href: "/dashboard" | "/dashboard/transactions" | "/dashboard/manage";
  /** Under `dashboard.nav` in the catalog. */
  label: "overview" | "transactions" | "manage";
  Icon: typeof BookOpen;
  /**
   * "/dashboard" must match exactly or it stays highlighted on every child
   * route. "/dashboard/manage" must NOT, so it stays highlighted while on
   * .../purposes, .../funding-sources or .../links.
   */
  exact?: boolean;
}[] = [
  { href: "/dashboard", label: "overview", Icon: BookOpen, exact: true },
  { href: "/dashboard/transactions", label: "transactions", Icon: ReceiptText },
  { href: "/dashboard/manage", label: "manage", Icon: Settings2 },
];

/**
 * One set of markup in three shapes, all by CSS: a title row and a bottom bar
 * on a phone, a narrow rail from `book` up, a labelled rail from `spread` up.
 * Not `useMediaQuery` — its `getServerSnapshot` returns false, so it would SSR
 * the phone's navigation everywhere and visibly jump to the rail on hydration.
 *
 * The bottom bar is opaque and the header scrolls away with the page: nothing
 * translucent moves over the figures.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("dashboard");
  const themePreference = useThemePreference();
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
      className="min-h-dvh [--rail:0rem] book:[--rail:6rem] spread:[--rail:13rem]"
    >
      <UpdateWatcher />
      <a
        href="#main"
        className="sr-only z-50 rounded-br-lg bg-card p-4 focus:not-sr-only focus:fixed focus:top-0 focus:left-0 focus:p-4"
      >
        {t("skipToContent")}
      </a>

      <header className="book:fixed book:inset-y-0 book:left-0 book:z-40 book:w-(--rail) book:border-r book:bg-cover">
        <div className="flex h-13 items-center justify-between gap-2 px-4 book:h-full book:flex-col book:items-stretch book:gap-8 book:overflow-y-auto book:px-1 book:py-7 spread:px-3.5">
          <Link
            href="/dashboard"
            translate="no"
            className="flex min-h-11 items-center gap-2 rounded-lg font-figure text-xl font-[630] tracking-[-0.05em] text-brand book:flex-col book:justify-center book:gap-1.5 book:text-[0.9375rem] spread:flex-row spread:gap-2 spread:text-2xl"
          >
            <Logo className="size-7.5 shrink-0 spread:size-8.5" />
            Grimoire
          </Link>

          <nav
            aria-label={t("nav.label")}
            className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pt-2.5 pr-20 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pl-2.5 max-[24rem]:pr-18 max-[24rem]:pl-1 book:static book:mt-6 book:border-0 book:bg-transparent book:p-0"
          >
            <ul className="flex gap-0.5 book:flex-col book:gap-2">
              {NAV.map(({ href, label, Icon, exact }) => (
                <li key={href} className="min-w-0 flex-1 book:flex-none">
                  <NavLink
                    href={href}
                    exact={exact}
                    className="flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full px-0.5 py-1.5 text-center text-xs leading-snug font-bold text-muted-foreground hover:bg-accent active:shadow-[inset_0_0_0_0.1rem_var(--brand)] book:rounded-2xl book:py-2.5 spread:min-h-11 spread:flex-row spread:justify-start spread:gap-3.5 spread:rounded-full spread:px-4 spread:py-0 spread:text-[0.9375rem]"
                    activeClassName="bg-accent font-extrabold text-brand"
                  >
                    <Icon className="size-5 shrink-0" strokeWidth={1.8} />
                    {t(`nav.${label}`)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <AddTransactionButton />

          <PreferencesMenu
            themePreference={themePreference}
            onSignOut={() => signOut.mutateAsync().catch(() => {})}
            className="text-muted-foreground book:mt-auto book:self-center"
          />
        </div>
      </header>

      {/* The bottom padding clears the phone's bar; the rail needs none. Past
          82rem the page is centred in what the rail leaves. */}
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-[min(100%-2rem,38rem)] pt-1 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none max-[24rem]:w-[calc(100%-1.5rem)] book:mr-0 book:ml-[max(var(--rail),(100%+var(--rail)-82rem)/2)] book:w-[min(82rem,100%-var(--rail))] book:px-[clamp(1.5rem,3.4vw,3.5rem)] book:pt-8 book:pb-12"
      >
        {children}
      </main>
    </div>
  );
}
