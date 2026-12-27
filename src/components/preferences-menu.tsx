"use client";
import type { ActionState } from "@/lib/types";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Ellipsis, LogOut } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import {
  THEME_PREFERENCES,
  persistTheme,
  type ThemePreference,
} from "@/lib/theme";

/**
 * Theme and sign-out behind one quiet button: both are rare, and the shell's
 * space belongs to the three screens and the add button.
 *
 * The theme is three explicit states rather than a two-way switch because
 * "system" is the default and a switch cannot express it — a user on a dark
 * phone would have no way back to "follow my phone" once they touched it. The
 * server-rendered preference seeds local state; after that this component owns
 * it, since `persistTheme` writes the cookie and toggles the class directly.
 *
 * Signing out asks first: it is one tap away from the theme rows, and getting
 * back in means typing a password. The confirmation is its own controlled
 * dialog, opened as the menu closes, so the two are never stacked.
 */
export function PreferencesMenu({
  themePreference,
  onSignOut,
  className,
}: {
  themePreference: ThemePreference;
  onSignOut: () => Promise<ActionState | void>;
  className?: string;
}) {
  const t = useTranslations("common.theme");
  const tShell = useTranslations("dashboard");
  const [preference, setPreference] = useState(themePreference);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        title={t("label")}
        trigger={
          <Button
            variant="ghost"
            size="icon"
            aria-label={tShell("preferences")}
            title={tShell("preferences")}
            className={className}
          >
            <Ellipsis className="size-5" />
          </Button>
        }
      >
        <div className="flex flex-col gap-1">
          {THEME_PREFERENCES.map((value) => (
            <Button
              key={value}
              variant="ghost"
              size="lg"
              aria-pressed={preference === value}
              className="justify-start px-3 aria-pressed:bg-accent aria-pressed:font-bold aria-pressed:text-brand"
              onClick={() => {
                setPreference(value);
                persistTheme(value);
                setOpen(false);
              }}
            >
              {t(value)}
              {preference === value && <Check className="ml-auto" />}
            </Button>
          ))}
          <hr className="my-2" />
          <Button
            variant="ghost"
            size="lg"
            className="justify-start px-3"
            onClick={() => {
              setOpen(false);
              setConfirming(true);
            }}
          >
            <LogOut />
            {tShell("signOut")}
          </Button>
        </div>
      </ResponsiveModal>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={tShell("signOutConfirm")}
        description={null}
        confirmLabel={tShell("signOut")}
        variant="default"
        onConfirm={onSignOut}
      />
    </>
  );
}
