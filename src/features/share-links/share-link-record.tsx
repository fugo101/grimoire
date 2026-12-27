import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { CHOICE } from "@/features/dimensions/choice-sheet";
import { ShareLinkForm } from "@/features/share-links/share-link-form";
import { useLast } from "@/hooks/use-last";
import { useOpenState } from "@/hooks/use-open-state";
import type { ShareLinkWithPurposes } from "@/lib/db/queries";
import type { ActionState, DimensionOption } from "@/lib/types";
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
  onDeleted,
  finalFocus,
}: {
  link: ShareLinkWithPurposes | null;
  purposes: DimensionOption[];
  onClose: () => void;
  onDeleted: () => void;
  finalFocus: () => HTMLElement | true;
}) {
  const t = useTranslations();
  const link = useLast(openLink);
  const [isEditing, setIsEditing] = useOpenState(openLink !== null, false);
  // The button that was pressed is gone, so focus moves into the form. Stable,
  // or every render would pull the focus back to the name.
  const focusName = useCallback((form: HTMLDivElement | null) => {
    form?.querySelector("input")?.focus({ preventScroll: true });
  }, []);

  const queryClient = useQueryClient();
  // A failure is left to the question that asked: it stays open and says so.
  // The list is refreshed first, or a dead address could still be copied.
  const onSuccess = async (result: ActionState) => {
    if (!result.success) return;
    await queryClient.invalidateQueries({ queryKey: ["shareLinks"] });
    onClose();
  };
  // Wrapped: a mutation passes its function a second argument, and a Server
  // Action would send that to the server too.
  const rotate = useMutation({
    mutationFn: (id: string) => rotateShareLinkCode(id),
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteShareLink(id),
    onSuccess: async (result) => {
      if (result.success) onDeleted();
      await onSuccess(result);
    },
  });

  if (!link) return null;
  const name = link.name || link.code;

  return (
    <ResponsiveModal
      open={openLink !== null}
      onOpenChange={(open) => !open && onClose()}
      title={isEditing ? t("shareLinks.list.editTitle") : name}
      kind={isEditing ? "form" : "plain"}
      finalFocus={finalFocus}
    >
      {isEditing ? (
        <div ref={focusName}>
          <ShareLinkForm
            purposes={purposes}
            defaultValues={link}
            onSuccess={onClose}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Button className={CHOICE} onClick={() => setIsEditing(true)}>
            {t("common.edit")}
          </Button>
          <ConfirmDialog
            trigger={
              <Button className={CHOICE}>{t("shareLinks.list.rotate")}</Button>
            }
            title={t("shareLinks.list.rotate")}
            description={t("shareLinks.list.rotateConfirm")}
            confirmLabel={t("shareLinks.list.rotateAction")}
            // Serious, but not a deletion, so it is not dressed as one.
            variant="default"
            onConfirm={() => rotate.mutateAsync(link.id)}
          />
          <hr className="my-1.5" />
          <ConfirmDialog
            trigger={
              <Button variant="danger" className={CHOICE}>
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
