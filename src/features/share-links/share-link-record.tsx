import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Pencil, RefreshCw, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { ShareLinkForm } from "@/features/share-links/share-link-form";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import type { ShareLinkWithPurposes } from "@/lib/db/queries";
import type { ActionState, PurposeListItem } from "@/lib/types";
import {
  deleteShareLink,
  rotateShareLinkCode,
} from "@/server/share-links.actions";

/**
 * The three rare things to do to a link. Editing takes over the same sheet
 * rather than stacking a second one on it, as a transaction's does.
 */
export function ShareLinkRecord({
  link: openLink,
  purposes,
  onClose,
}: {
  link: ShareLinkWithPurposes | null;
  purposes: PurposeListItem[];
  onClose: () => void;
}) {
  const t = useTranslations();
  const [isEditing, setIsEditing] = useState(false);
  // The last link opened, kept so the sheet still has its content while it
  // slides away.
  const [link, setLink] = useState(openLink);
  if (openLink && openLink !== link) {
    setLink(openLink);
    setIsEditing(false);
  }

  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const toastError = useErrorToast();
  // A thrown failure is left to the question that asked: it stays open and
  // says so.
  const onSuccess = async (result: ActionState) => {
    if (!result.success) {
      toastError(errorMessage(result.error));
      return;
    }
    onClose();
    await queryClient.invalidateQueries({ queryKey: ["shareLinks"] });
  };
  // Wrapped: a mutation passes its function a second argument, and a Server
  // Action would send that to the server too.
  const rotate = useMutation({
    mutationFn: (id: string) => rotateShareLinkCode(id),
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteShareLink(id),
    onSuccess,
  });

  if (!link) return null;
  const name = link.name || link.code;
  const row = "justify-start px-3";

  return (
    <ResponsiveModal
      open={openLink !== null}
      onOpenChange={(open) => !open && onClose()}
      title={isEditing ? t("shareLinks.list.editTitle") : name}
      kind={isEditing ? "form" : "plain"}
    >
      {isEditing ? (
        // The button that was pressed is gone, so focus moves into the form.
        <div
          tabIndex={-1}
          className="outline-none"
          ref={(el) => el?.focus({ preventScroll: true })}
        >
          <ShareLinkForm
            purposes={purposes}
            defaultValues={link}
            onSuccess={onClose}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <Button
            variant="ghost"
            size="lg"
            className={row}
            onClick={() => setIsEditing(true)}
          >
            <Pencil />
            {t("common.edit")}
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="lg" className={row}>
                <RefreshCw />
                {t("shareLinks.list.rotate")}
              </Button>
            }
            title={t("shareLinks.list.rotate")}
            description={t("shareLinks.list.rotateConfirm")}
            confirmLabel={t("shareLinks.list.rotateAction")}
            // Serious, but not a deletion, so it is not dressed as one.
            variant="default"
            onConfirm={() => rotate.mutateAsync(link.id)}
          />
          <hr className="my-2" />
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="lg"
                className={`${row} text-destructive`}
              >
                <Trash2 />
                {t("common.delete")}
              </Button>
            }
            title={t("shareLinks.list.deleteTitle")}
            description={t("shareLinks.list.deleteConfirm", { name })}
            onConfirm={() => remove.mutateAsync(link.id)}
          />
        </div>
      )}
    </ResponsiveModal>
  );
}
