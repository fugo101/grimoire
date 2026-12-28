"use client";

import { useTranslations } from "next-intl";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleTheme } from "@/lib/theme";

/**
 * One switch, named by what a tap gives. There is no third choice to explain:
 * untouched, the page follows the phone, and choosing what the phone already
 * uses goes back to following it (`toggleTheme`).
 *
 * Both names are rendered and CSS shows the right one. Which theme is on is
 * known only in the browser, before React runs, so picking the word in
 * JavaScript would show the wrong one until hydration.
 */
export function ThemeButton({
  ...props
}: Pick<
  React.ComponentProps<typeof Button>,
  "className" | "contentClassName"
>) {
  const t = useTranslations("common.theme");
  return (
    <Button {...props} onClick={toggleTheme}>
      <span className="contents dark:hidden">
        <Moon aria-hidden />
        {t("toDark")}
      </span>
      <span className="hidden dark:contents">
        <Sun aria-hidden />
        {t("toLight")}
      </span>
    </Button>
  );
}
