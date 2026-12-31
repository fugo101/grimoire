"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertDialog,
  AlertDialogActions,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { SlowNote } from "@/components/slow-note";
import { Button, buttonRender } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useErrorMessage } from "@/hooks/use-error-message";
import { isOffline } from "@/hooks/use-offline";
import type { ActionState } from "@/lib/types";

/**
 * Works two ways.
 *
 * Uncontrolled (pass `trigger`) is the common case: the button that opens it
 * lives inside. Controlled (pass `open` + `onOpenChange`, no trigger) exists for
 * callers whose trigger cannot host the dialog — a dropdown menu item unmounts
 * when the menu closes, taking an inline dialog with it.
 */
export function ConfirmDialog({
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = "danger",
  onConfirm,
}: {
  /** A `Button`. */
  trigger?: React.ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  /** `null` when the title alone says it; left out, a generic question. */
  description?: string | null;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Not every confirmation is a deletion — rotating a share code is not. */
  variant?: "danger" | "accent";
  /** A refusal it returns, or a failure it throws, is said in the dialog. */
  onConfirm: () => Promise<ActionState | void>;
}) {
  const t = useTranslations("common");
  const errorMessage = useErrorMessage();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (isControlled) setControlledOpen?.(next);
    else setUncontrolledOpen(next);
  };
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async (e: React.MouseEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const result = await onConfirm();
      if (result && !result.success) {
        setError(errorMessage(result.error) ?? t("confirm.failed"));
      } else setOpen(false);
    } catch {
      // The error's own message is no use: a Server Action's arrives redacted
      // and in English.
      setError(isOffline() ? t("toast.offline") : t("confirm.failed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        // Escape too: closed now, nothing would say how it ended.
        if (isLoading) return;
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      {trigger && <AlertDialogTrigger {...buttonRender(trigger)} />}
      <AlertDialogContent>
        <AlertDialogTitle>{title ?? t("confirm.title")}</AlertDialogTitle>
        {description !== null && (
          <AlertDialogDescription>
            {description ?? t("confirm.description")}
          </AlertDialogDescription>
        )}
        {error && (
          <p
            role="alert"
            className="mt-3 text-[0.8125rem] leading-normal font-semibold text-[var(--lq-danger-text)]"
          >
            {error}
          </p>
        )}
        <SlowNote isWaiting={isLoading} className="mt-3" />
        <AlertDialogActions>
          <AlertDialogClose
            disabled={isLoading}
            {...buttonRender(<Button>{cancelLabel ?? t("cancel")}</Button>)}
          />
          <Button
            variant={variant}
            onClick={handleConfirm}
            disabled={isLoading}
            aria-busy={isLoading || undefined}
            focusableWhenDisabled={isLoading}
          >
            {isLoading && <Spinner className="size-4" />}
            {confirmLabel ?? t("delete")}
          </Button>
        </AlertDialogActions>
      </AlertDialogContent>
    </AlertDialog>
  );
}
