"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  THEME_PREFERENCES,
  persistTheme,
  type ThemePreference,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

/**
 * Three explicit states rather than a two-way switch, because "system" is the
 * default and a switch cannot express it — a user on a dark phone would have no
 * way back to "follow my phone" once they touched it.
 *
 * `themePreference` is passed in rather than read from context: the root
 * layout reads the theme cookie via `cookies()` and passes it down as a plain
 * prop, since the App Router has no route-context equivalent to hand it to
 * every caller directly.
 *
 * The server-rendered preference seeds local state; after that this component
 * owns it, since `persistTheme` writes the cookie and toggles the class
 * directly. Nothing is invalidated and no request is made, so switching is
 * instant.
 */
export function ThemeToggle({
  themePreference,
  className,
}: {
  themePreference: ThemePreference;
  className?: string;
}) {
  const t = useTranslations("common.theme");
  const [preference, setPreference] =
    useState<ThemePreference>(themePreference);

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn("flex flex-wrap justify-center gap-1", className)}
    >
      {THEME_PREFERENCES.map((value) => (
        <Button
          key={value}
          type="button"
          variant="ghost"
          size="lg"
          // aria-pressed rather than aria-current: these are toggle buttons,
          // and only one is pressed at a time.
          aria-pressed={preference === value}
          onClick={() => {
            setPreference(value);
            persistTheme(value);
          }}
          className="px-3.5 text-muted-foreground aria-pressed:bg-accent aria-pressed:font-bold aria-pressed:text-brand aria-pressed:underline aria-pressed:underline-offset-[0.2em]"
        >
          {t(value)}
        </Button>
      ))}
    </div>
  );
}
