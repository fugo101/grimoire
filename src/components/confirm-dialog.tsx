"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
  variant = "destructive",
  onConfirm,
}: {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  /** `null` when the title alone says it; left out, a generic question. */
  description?: string | null;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Not every confirmation is a deletion — rotating a share code is not. */
  variant?: React.ComponentProps<typeof AlertDialogAction>["variant"];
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
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      {trigger && <AlertDialogTrigger render={trigger as React.ReactElement} />}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title ?? t("confirm.title")}</AlertDialogTitle>
          {description !== null && (
            <AlertDialogDescription>
              {description ?? t("confirm.description")}
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>
            {cancelLabel ?? t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={variant}
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {isLoading ? <Spinner /> : variant === "destructive" && <Trash2 />}
            {confirmLabel ?? t("delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
