/**
 * iOS draws no splash from the web app manifest the way Android does. Between
 * tapping the home-screen icon and the first paint it shows a plain screen in
 * the system colour, unless the page offered an `apple-touch-startup-image`
 * whose media query matches the device's exact portrait screen (#197). A
 * device with no matching image stays blank, so every current iPhone screen is
 * listed here.
 *
 * The PNGs in `public/splash/` are generated from this list by
 * `scripts/generate-startup-images.ts`. Rerun it after changing the list or the
 * icon; `startup-images.test.ts` fails if a file is missing or the wrong size.
 *
 * No imports: the generator runs this file directly under Node's type
 * stripping, where the `@/` alias does not resolve.
 */

/** A portrait screen in CSS pixels, and its device pixel ratio. */
export type Screen = { width: number; height: number; ratio: number };

/** Current and recent iPhones, de-duplicated by screen. */
export const IPHONE_SCREENS: readonly Screen[] = [
  { width: 440, height: 956, ratio: 3 }, // 17 Pro Max, 16 Pro Max
  { width: 420, height: 912, ratio: 3 }, // Air
  { width: 402, height: 874, ratio: 3 }, // 17, 17 Pro, 16 Pro
  { width: 430, height: 932, ratio: 3 }, // 16 Plus, 15 Plus, 15 Pro Max, 14 Pro Max
  { width: 393, height: 852, ratio: 3 }, // 16, 15, 15 Pro, 14 Pro
  { width: 428, height: 926, ratio: 3 }, // 14 Plus, 13 Pro Max, 12 Pro Max
  { width: 390, height: 844, ratio: 3 }, // 16e, 14, 13, 13 Pro, 12, 12 Pro
  { width: 375, height: 812, ratio: 3 }, // 13 mini, 12 mini, 11 Pro, XS, X
  { width: 414, height: 896, ratio: 3 }, // 11 Pro Max, XS Max
  { width: 414, height: 896, ratio: 2 }, // 11, XR
  { width: 414, height: 736, ratio: 3 }, // 8 Plus
  { width: 375, height: 667, ratio: 2 }, // SE (2nd, 3rd), 8
];

export type SplashTheme = "light" | "dark";

export function splashPath(screen: Screen, theme: SplashTheme): string {
  const w = screen.width * screen.ratio;
  const h = screen.height * screen.ratio;
  return `/splash/${w}x${h}-${theme}.png`;
}

export function splashMedia(screen: Screen, theme: SplashTheme): string {
  const base =
    `(device-width: ${screen.width}px) and (device-height: ${screen.height}px)` +
    ` and (-webkit-device-pixel-ratio: ${screen.ratio}) and (orientation: portrait)`;
  return theme === "dark" ? `${base} and (prefers-color-scheme: dark)` : base;
}

/**
 * `<link rel="apple-touch-startup-image">` descriptors for Next's
 * `metadata.icons.other`. Every light image comes first with no colour-scheme
 * condition, so a device that ignores `prefers-color-scheme` here still gets a
 * splash; the dark ones follow, so they win where it is honoured.
 */
export const STARTUP_IMAGES = (["light", "dark"] as const).flatMap((theme) =>
  IPHONE_SCREENS.map((screen) => ({
    rel: "apple-touch-startup-image",
    url: splashPath(screen, theme),
    media: splashMedia(screen, theme),
  }))
);
