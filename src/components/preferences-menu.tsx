"use client";
import type { ActionState } from "@/lib/types";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Ellipsis } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ResponsiveModal } from "@/components/responsive-modal";
import { ThemeButton } from "@/components/theme-button";
import { Button } from "@/components/ui/button";
import { CHOICE } from "@/features/dimensions/choice-sheet";

/**
 * Theme and sign-out behind one quiet button: both are rare, and the shell's
 * space belongs to the three screens and the add button. The menu stays open
 * after a change of theme, so that the change is seen.
 *
 * Signing out asks first: it is one tap away from the theme, and getting back
 * in means typing a password. The confirmation is its own controlled dialog,
 * opened as the menu closes, so the two are never stacked.
 */
export function PreferencesMenu({
  onSignOut,
  className,
}: {
  onSignOut: () => Promise<ActionState | void>;
  className?: string;
}) {
  const t = useTranslations("dashboard");
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        title={t("preferences")}
        trigger={
          <Button
            size="icon"
            aria-label={t("preferences")}
            title={t("preferences")}
            className={className}
          >
            <Ellipsis />
          </Button>
        }
      >
        <ThemeButton {...CHOICE} />
        <hr className="my-3" />
        <Button
          {...CHOICE}
          onClick={() => {
            setOpen(false);
            setConfirming(true);
          }}
        >
          {t("signOut")}
        </Button>
      </ResponsiveModal>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("signOutConfirm")}
        description={null}
        confirmLabel={t("signOut")}
        variant="accent"
        onConfirm={onSignOut}
      />
    </>
  );
}
