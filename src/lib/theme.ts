export const THEME_COOKIE_NAME = "theme";

/** What the user picked. "system" defers to the OS setting at render time. */
export type ThemePreference = "light" | "dark" | "system";

const THEME_PREFERENCES = ["light", "dark", "system"] as const;

export const DEFAULT_THEME_PREFERENCE: ThemePreference = "system";

export function isThemePreference(value: unknown): value is ThemePreference {
  return THEME_PREFERENCES.includes(value as ThemePreference);
}

export const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

const LIGHT_MEDIA_QUERY = "(prefers-color-scheme: light)";

// The --background tokens in app.css. `theme.test.ts` reads them from there.
export const THEME_BACKGROUND = {
  light: "#f2f1ee",
  dark: "#141617",
} as const;

export function themeChrome(preference: ThemePreference) {
  const followsSystem = preference === "system";
  const colorScheme: "light" | "dark" | "light dark" = followsSystem
    ? "light dark"
    : preference;
  return {
    themeColor: [
      {
        media: LIGHT_MEDIA_QUERY,
        color: THEME_BACKGROUND[followsSystem ? "light" : preference],
      },
      {
        media: DARK_MEDIA_QUERY,
        color: THEME_BACKGROUND[followsSystem ? "dark" : preference],
      },
    ],
    colorScheme,
  };
}

/**
 * Runs synchronously in <head>, before the browser paints anything.
 *
 * The server knows the stored preference and renders `class="dark"` for an
 * explicit choice, so that case needs no script. "system" is the case that does:
 * it is the default, it depends on a value only the browser holds, and getting
 * it wrong means every dark-mode user sees a white flash on every page load.
 * Resolving it here rather than in an effect is the difference between "no
 * flash" and "flash on every navigation that remounts the document".
 *
 * Kept dependency-free and wrapped in try/catch: if this throws, the page must
 * still render, just in the server-rendered theme.
 */
export const THEME_INIT_SCRIPT = `(function(){try{
var m=document.cookie.match(/(?:^|;\\s*)theme=([^;]*)/);
var p=m?decodeURIComponent(m[1]):"${DEFAULT_THEME_PREFERENCE}";
var d=p==="dark"||(p==="system"&&window.matchMedia("${DARK_MEDIA_QUERY}").matches);
document.documentElement.classList.toggle("dark",d);
}catch(e){}})();`;

/** Resolve a preference to the class that should sit on <html>, client-side. */
export function resolveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference !== "system") return preference;
  if (typeof window === "undefined") return "light";
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? "dark" : "light";
}

/**
 * Persist the choice and apply it immediately.
 *
 * The cookie is intentionally not httpOnly — it carries no authority, only a
 * display preference, and writing it here avoids a server round-trip for what
 * should feel instant. It still reaches the server on the next request, which
 * is what lets SSR render the right theme.
 */
export function persistTheme(preference: ThemePreference) {
  const oneYear = 60 * 60 * 24 * 365;
  document.cookie = `${THEME_COOKIE_NAME}=${preference}; path=/; max-age=${oneYear}; samesite=lax`;
  const { themeColor, colorScheme } = themeChrome(preference);
  // Keep Next's viewport elements in place so React can reconcile them.
  for (const { media, color } of themeColor) {
    document
      .querySelector(`meta[name="theme-color"][media="${media}"]`)
      ?.setAttribute("content", color);
  }
  document
    .querySelector('meta[name="color-scheme"]')
    ?.setAttribute("content", colorScheme);
  document.documentElement.classList.toggle(
    "dark",
    resolveTheme(preference) === "dark"
  );
}

/**
 * The one switch there is: to the other theme. Choosing what the device already
 * uses stores "system", so whoever tries the button and taps back is following
 * their phone again without having to know that such a choice exists.
 */
export function toggleTheme() {
  const dark = !document.documentElement.classList.contains("dark");
  const deviceIsDark = window.matchMedia(DARK_MEDIA_QUERY).matches;
  persistTheme(dark === deviceIsDark ? "system" : dark ? "dark" : "light");
}

/**
 * Puts the theme on <html> and keeps an open page with its device when that
 * changes at dusk, unless a theme was chosen. Applies it once at the start too:
 * the page of a dead report link is built in the browser, where
 * THEME_INIT_SCRIPT never runs, and React rewrites the class when a refresh
 * brings another stored choice. Reads the cookie the script reads. Returns the
 * cleanup.
 */
export function followDeviceTheme(): () => void {
  const media = window.matchMedia(DARK_MEDIA_QUERY);
  const apply = () => {
    const stored = /(?:^|;\s*)theme=(light|dark)/.exec(document.cookie);
    document.documentElement.classList.toggle(
      "dark",
      stored ? stored[1] === "dark" : media.matches
    );
  };
  apply();
  media.addEventListener("change", apply);
  return () => media.removeEventListener("change", apply);
}
