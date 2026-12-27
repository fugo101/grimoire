import { useTranslations } from "next-intl";
import { NavLink } from "@/components/nav-link";
import { buttonVariants } from "@/components/ui/button";
import { AppVersion } from "./app-version";
import {
  FUNDING_SOURCE_COPY,
  PURPOSE_COPY,
} from "@/features/dimensions/dimension-copy";
import { cn } from "@/lib/utils";

/**
 * Each tab's label is a catalog key. The two dimension tabs reuse the
 * dimension's own `plural`, so a tab can never name a dimension differently
 * from the screen it opens.
 */
const TABS = [
  {
    href: "/dashboard/manage/purposes",
    label: `${PURPOSE_COPY.namespace}.plural`,
  },
  {
    href: "/dashboard/manage/funding-sources",
    label: `${FUNDING_SOURCE_COPY.namespace}.plural`,
  },
  { href: "/dashboard/manage/links", label: "dashboard.manage.links" },
] as const;

/**
 * The two dimensions and the share links are all "set it up once" screens, so
 * they share a tab rather than each taking a slot in the bottom bar next to
 * the two screens used daily.
 *
 * The tabs grow from their content (`flex-auto`) rather than taking a third
 * each: equal thirds of a 360px phone leave "Mục đích chi" wrapping while
 * "Link" has room to spare (#138). Under 15rem of width they stack.
 *
 * Built from plain nav links rather than the Tabs component on purpose.
 * Tabs is a tab-*panel* widget: it owns the selected value and pairs each
 * `role="tab"` with a `tabpanel` in the same document. These switch routes,
 * so the URL is the selected value and there is no panel — `<nav>` with
 * `aria-current="page"` is the honest markup.
 *
 * No data to prefetch here, so unlike the pages below this is a plain
 * server component with no HydrationBoundary — it just composes markup
 * around `{children}`, interleaving `NavLink` (a client leaf) the way any
 * Server Component may.
 */
export default function ManageLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations();
  return (
    // The container every screen under here lays itself out by.
    <div className="@container/manage mx-auto max-w-[58rem]">
      <h1 className="mx-inset mt-2 mb-3.5">{t("dashboard.manage.title")}</h1>

      <nav aria-label={t("dashboard.manage.nav")} className="mb-3.5">
        <ul className="flex flex-wrap gap-2 @max-[21rem]/manage:gap-1 @max-[15rem]/manage:grid">
          {TABS.map((tab) => (
            <li key={tab.href} className="flex flex-auto">
              <NavLink
                href={tab.href}
                className={cn(
                  buttonVariants(),
                  "w-full px-2 text-center @max-[21rem]/manage:px-1 @max-[21rem]/manage:text-[0.8125rem]"
                )}
              >
                {t(tab.label)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {children}

      <AppVersion />
    </div>
  );
}
