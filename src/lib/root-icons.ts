import { STARTUP_IMAGES } from "./startup-images";

export const ROOT_ICONS = {
  icon: "/favicon.ico",
  apple: "/icons/apple-touch-icon.png",
} as const;

/**
 * For the pages that link the manifest (`/dashboard/**` and `/login`), the
 * only ones a home-screen app is added from: the root icons plus the iOS
 * splash screens. Next replaces a parent's `icons` instead of merging, so this
 * repeats `ROOT_ICONS`. The Public Report never offers an install, so it never
 * carries the splash links either.
 */
export const INSTALLED_APP_ICONS = {
  ...ROOT_ICONS,
  other: STARTUP_IMAGES,
};
