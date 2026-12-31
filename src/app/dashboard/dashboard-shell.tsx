"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PreferencesMenu } from "@/components/preferences-menu";
import { UpdateWatcher } from "@/features/app-update/update-watcher";
import { AddTransactionButton } from "@/features/transactions/add-transaction-button";
import { TabBar, TabBarDock, TabBarItem } from "@/components/ui/tab-bar";
import { usePrefetchScreens } from "@/hooks/use-prefetch-screens";
import { logout } from "@/server/auth.actions";

const NAV: {
  href: "/dashboard" | "/dashboard/transactions" | "/dashboard/manage/purposes";
  /** Under `dashboard.nav` in the catalog. */
  label: "overview" | "transactions" | "manage";
  /** "/dashboard" is above every other screen, so it has to match exactly. */
  exact?: boolean;
  /**
   * "Quản lý" opens the first of its screens and is current on all of them. It
   * does not link to `/dashboard/manage` itself: that is a redirect, and every
   * tap would wait for the server twice.
   */
  within?: "/dashboard/manage";
}[] = [
  { href: "/dashboard", label: "overview", exact: true },
  { href: "/dashboard/transactions", label: "transactions" },
  {
    href: "/dashboard/manage/purposes",
    label: "manage",
    within: "/dashboard/manage",
  },
];

/**
 * One set of markup in two shapes, both by CSS: a title row and a bottom bar
 * on a phone, one row at the top from `desk` up. Not `useMediaQuery` — its
 * `getServerSnapshot` returns false, so it would SSR the phone's navigation
 * everywhere and visibly jump on hydration. The three screens are words, with
 * no icons to learn.
 *
 * The bar is thin glass and floats: figures do pass under it. The page melts
 * away around it, which is what keeps its words legible over any of them and
 * leaves no half line of figures to be misread.
 * The header scrolls away with the page and covers nothing.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const queryClient = useQueryClient();
  usePrefetchScreens();

  /**
   * `logout` returns a plain `{success: true}` rather than throwing a
   * redirect (Next Server Actions can't be relied on to survive a thrown
   * redirect the way TanStack Router's client-side one did) — the shell does
   * the navigation itself once the action resolves. `removeQueries()` evicts
   * the whole client cache (not just `invalidate` — there is no `["session"]`
   * query left to invalidate, auth state lives only in the cookie now), then
   * a real navigation plus `refresh()` clears the App Router's own cached RSC
   * payload for `/dashboard`, which could otherwise reappear on Back.
   *
   * A failure is left to the question that asked: it stays open and says so.
   */
  const signOut = useMutation({
    mutationFn: () => logout(),
    onSuccess: () => {
      queryClient.removeQueries();
      router.replace("/login");
      router.refresh();
    },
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

        <TabBarDock>
          <nav
            aria-label={t("nav.label")}
            className="max-desk:min-w-0 max-desk:flex-1 desk:mr-auto"
          >
            <TabBar>
              {NAV.map(({ href, label, exact, within }) => (
                <TabBarItem
                  key={href}
                  href={href}
                  exact={exact}
                  within={within}
                  prefetch
                >
                  {t(`nav.${label}`)}
                </TabBarItem>
              ))}
            </TabBar>
          </nav>
          <AddTransactionButton />
        </TabBarDock>

        <PreferencesMenu
          onSignOut={async () => {
            await signOut.mutateAsync();
            // Never done: the question stays busy until the sign-in page takes
            // its place, and nobody is left on a dashboard they have left.
            await new Promise(() => {});
          }}
        />
      </header>

      {/* The last row comes to rest above the phone's bar. */}
      <main
        id="main"
        tabIndex={-1}
        className="pb-8 outline-none max-desk:pb-(--dock-room)"
      >
        {children}
      </main>
    </div>
  );
}
