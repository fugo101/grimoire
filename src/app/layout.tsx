import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies, headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import "@/styles/app.css";
import { ROOT_ICONS } from "@/lib/root-icons";
import {
  DEFAULT_THEME_PREFERENCE,
  THEME_COOKIE_NAME,
  THEME_INIT_SCRIPT,
  isThemePreference,
  themeChrome,
} from "@/lib/theme";
import { cn } from "@/lib/utils";
import { Providers } from "./providers";

/*
 * Manrope for text, Literata for headings, notes and amounts. Each is two
 * faces so that each keeps Fontsource's own Unicode range. All four are
 * preloaded: every screen has Vietnamese in both families, ₫ included, so none
 * of them is optional. next/font reads these options at build time, which is
 * why the ranges are written out rather than shared.
 */
const text = localFont({
  src: "../fonts/manrope-latin-wght-normal.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--font-text",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0305-0307,U+0328,U+2000-206F,U+20AC,U+2122,U+2190-21FF,U+2212,U+FEFF,U+FFFD",
    },
  ],
});

const textVietnamese = localFont({
  src: "../fonts/manrope-vietnamese-wght-normal.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--font-text-vietnamese",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB",
    },
  ],
});

const figure = localFont({
  src: "../fonts/literata-latin-wght-normal.woff2",
  weight: "200 900",
  display: "swap",
  variable: "--font-figure-latin",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0305-0307,U+0328,U+2000-206F,U+20AC,U+2122,U+2190-21FF,U+2212,U+FEFF,U+FFFD",
    },
  ],
});

const figureVietnamese = localFont({
  src: "../fonts/literata-vietnamese-wght-normal.woff2",
  weight: "200 900",
  display: "swap",
  variable: "--font-figure-vietnamese",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB",
    },
  ],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("app.metadata");
  return {
    title: t("title"),
    description: t("description"),
    icons: ROOT_ICONS,
  };
}

async function readThemePreference() {
  const raw = (await cookies()).get(THEME_COOKIE_NAME)?.value;
  return isThemePreference(raw) ? raw : DEFAULT_THEME_PREFERENCE;
}

export async function generateViewport(): Promise<Viewport> {
  return {
    width: "device-width",
    initialScale: 1,
    ...themeChrome(await readThemePreference()),
  };
}

/**
 * Port of `__root.tsx`. Reading `cookies()` here (for theme, same as
 * `theme.functions.ts`'s `getCookie` today) opts the whole tree out of static
 * generation — see plan hazard 3: without a per-request read somewhere in the
 * root, `/login` and the `/dashboard/manage/*` screens have no per-request
 * input at the page level and Next could prerender them once at build time,
 * baking one admin's data into a static shell served forever.
 *
 * `export const dynamic = "force-dynamic"` below is not redundant with that
 * read. `next build`'s static-generation attempt renders a page's own async
 * Server Component concurrently with its ancestor layouts rather than
 * strictly after them, so a page that calls a `lib/db/queries.ts`/
 * `server/*.queries.ts` function directly (PR 7 onward — the whole point of
 * the self-fetch-avoidance rule in `query-options.ts`) can open `data.db`
 * before this layout's `cookies()` call ever gets a chance to bail the
 * render out. `force-dynamic` is checked per route segment before any
 * component body runs at all, cascades to every nested layout/page, and
 * closes that gap for good — confirmed by tracing an actual `next build`
 * that reproduced the leak without it.
 */
export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const themePreference = await readThemePreference();
  /*
   * Next attaches the nonce to its own framework and page bundles by parsing
   * the CSP header off the request, but it cannot know about a script this
   * file writes by hand — so `src/proxy.ts` also forwards the value as
   * `x-nonce` for exactly this one tag.
   */
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const locale = await getLocale();

  return (
    /*
     * The server adds "dark" for an explicit dark preference. For "system",
     * THEME_INIT_SCRIPT resolves the theme in <head> before first paint.
     *
     * suppressHydrationWarning is required precisely because of that script: it
     * mutates this element's class between SSR and hydration, which React would
     * otherwise report as a mismatch. It suppresses the warning for this element
     * only, not its subtree.
     */
    <html
      lang={locale}
      className={cn(
        text.variable,
        textVietnamese.variable,
        figure.variable,
        figureVietnamese.variable,
        themePreference === "dark" && "dark"
      )}
      suppressHydrationWarning
    >
      <head>
        {/* Same inline, dependency-free init script as __root.tsx: must run
            synchronously in <head>, before the browser paints anything. */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="antialiased">
        {/* Rendered here, in a Server Component, so it inherits the locale and
            messages from `src/i18n/request.ts` without either being passed
            through `Providers` as props. */}
        <NextIntlClientProvider>
          <Providers themePreference={themePreference}>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
