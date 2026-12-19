"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, LogOut, Receipt, Settings } from "lucide-react";
import { NavLink } from "@/components/nav-link";
import { SubmitButton } from "@/components/submit-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { UpdateWatcher } from "@/features/app-update/update-watcher";
import { AddTransactionButton } from "@/features/transactions/add-transaction-button";
import { useThemePreference } from "@/app/theme-context";
import { useErrorToast } from "@/hooks/use-error-toast";
import {
  fundingSourcesQueryOptions,
  purposesQueryOptions,
} from "@/lib/query-options";
import { logout } from "@/server/auth.actions";
import { cn } from "@/lib/utils";

const NAV: {
  href: "/dashboard" | "/dashboard/transactions" | "/dashboard/manage";
  /** Under `dashboard.nav` in the catalog. */
  label: "overview" | "transactions" | "manage";
  Icon: typeof LayoutGrid;
  /**
   * "/dashboard" must match exactly or it stays highlighted on every child
   * route. "/dashboard/manage" must NOT, so it stays highlighted while on
   * .../purposes, .../funding-sources or .../links.
   */
  exact?: boolean;
}[] = [
  { href: "/dashboard", label: "overview", Icon: LayoutGrid, exact: true },
  { href: "/dashboard/transactions", label: "transactions", Icon: Receipt },
  { href: "/dashboard/manage", label: "manage", Icon: Settings },
];

/**
 * Both navigations are always in the HTML and swapped with `md:` classes
 * rather than by `useMediaQuery` — that hook's `getServerSnapshot` returns
 * false, so it would SSR the mobile branch everywhere and visibly jump to
 * the header on hydration for desktop's primary navigation.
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
    <div data-app-shell className="min-h-dvh bg-background">
      <UpdateWatcher />
      {/* Desktop: horizontal header. Hidden below md. */}
      <header className="sticky top-0 z-40 hidden border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:block">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
          <span className="font-semibold tracking-tight">Grimoire</span>
          <nav className="flex flex-1 items-center gap-1">
            {NAV.map(({ href, label, Icon, exact }) => (
              <NavLink
                key={href}
                href={href}
                exact={exact}
                className="flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                activeClassName="bg-accent text-foreground"
              >
                <Icon className="size-4" />
                {t(`nav.${label}`)}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle themePreference={themePreference} />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                signOut.mutate();
              }}
            >
              <SubmitButton variant="ghost" isLoading={signOut.isPending}>
                <LogOut />
                {t("signOut")}
              </SubmitButton>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile: compact title bar. The nav itself lives at the bottom. */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:hidden">
        <span className="font-semibold tracking-tight">Grimoire</span>
        <div className="flex items-center gap-2">
          <ThemeToggle themePreference={themePreference} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              signOut.mutate();
            }}
          >
            <SubmitButton
              variant="ghost"
              size="icon"
              isLoading={signOut.isPending}
              aria-label={t("signOut")}
            >
              <LogOut />
            </SubmitButton>
          </form>
        </div>
      </header>

      {/*
       * pb-28 clears the 64px bottom bar plus the floating button above it.
       * Desktop has neither, so the padding is dropped from md up.
       */}
      <main className="mx-auto max-w-6xl px-4 py-6 pb-28 md:pb-6">
        {children}
      </main>

      {/* Floating add button — thumb reach, mobile only. */}
      <div
        className="fixed right-4 z-40 md:hidden"
        style={{ bottom: "calc(5rem + env(safe-area-inset-bottom))" }}
      >
        <FloatingAddTransaction />
      </div>

      <nav
        aria-label={t("nav.label")}
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="flex">
          {NAV.map(({ href, label, Icon, exact }) => (
            <li key={href} className="flex-1">
              <NavLink
                href={href}
                exact={exact}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1",
                  "text-xs font-medium text-muted-foreground transition-colors"
                )}
                activeClassName="text-brand"
              >
                <Icon className="size-5" />
                {t(`nav.${label}`)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/**
 * The floating add button is the only part of the shell that reads data. It
 * uses `useQuery`, not `useSuspenseQuery`, so the shell needs no Suspense
 * boundary: the layout's hydrated cache always holds both dimensions on a real
 * render, and in the one moment it does not — right after sign-out's
 * `queryClient.removeQueries()`, while the shell is still mounted mid-redirect
 * — the button simply is not drawn.
 *
 * A boundary here, or around the whole shell as the layout used to have, is
 * not free even when nothing suspends. React's server renderer outlines a
 * *completed* boundary of more than 500 bytes once the flushed HTML passes
 * `progressiveChunkSize` (12.8 kB): its content goes out hidden and a script
 * reveals it later. The shell's boundary had a `null` fallback, so every cold
 * open painted a blank page until that script ran (#197).
 */
function FloatingAddTransaction() {
  const { data: purposes } = useQuery(purposesQueryOptions());
  const { data: fundingSources } = useQuery(fundingSourcesQueryOptions());
  if (!purposes || !fundingSources) return null;
  return (
    <AddTransactionButton
      purposes={purposes}
      fundingSources={fundingSources}
      appearance="floating"
    />
  );
}
