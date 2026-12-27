import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import { TransactionForm } from "@/features/transactions/transaction-form";
import { useFormatters } from "@/hooks/use-formatters";
import { useLast } from "@/hooks/use-last";
import { useOpenState } from "@/hooks/use-open-state";
import type { FundingSource } from "@/lib/db/schema";
import { formatTime } from "@/lib/format";
import { markLookup } from "@/lib/purpose-marks";
import type { PurposeListItem, TransactionTableRow } from "@/lib/types";
import { deleteTransaction } from "@/server/transactions.actions";

/**
 * One transaction in full, with the two things that can be done to it. Editing
 * takes over the same sheet rather than stacking a second one on it.
 */
export function TransactionRecord({
  row: openRow,
  purposes,
  fundingSources,
  onClose,
}: {
  row: TransactionTableRow | null;
  purposes: PurposeListItem[];
  fundingSources: FundingSource[];
  onClose: () => void;
}) {
  const t = useTranslations();
  const { formatRelativeDay, formatVND } = useFormatters();
  const row = useLast(openRow);
  const [isEditing, setIsEditing] = useOpenState(openRow !== null, false);

  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: string) => deleteTransaction(id),
    onSuccess: async (result) => {
      if (!result.success) return;
      onClose();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
        queryClient.invalidateQueries({ queryKey: ["overview"] }),
      ]);
    },
  });

  if (!row) return null;
  const amount = formatVND(row.amount);
  const field = (label: string, value: React.ReactNode) => (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-2 text-base wrap-anywhere">
        {value}
      </dd>
    </div>
  );

  return (
    <ResponsiveModal
      open={openRow !== null}
      onOpenChange={(open) => !open && onClose()}
      title={isEditing ? t("transactions.editTitle") : amount}
      kind={isEditing ? "form" : "plain"}
    >
      {isEditing ? (
        // The button that was pressed is gone, so focus moves into the form.
        <div
          tabIndex={-1}
          className="outline-none"
          ref={(el) => el?.focus({ preventScroll: true })}
        >
          <TransactionForm
            purposes={purposes}
            fundingSources={fundingSources}
            defaultValues={{
              id: row.id,
              amount: row.amount,
              note: row.note,
              date: row.date,
              purposeId: row.purposeId,
              fundingSourceId: row.fundingSourceId,
            }}
            onSuccess={onClose}
          />
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {formatRelativeDay(row.date)}, {formatTime(row.date)}
          </p>
          <p className="my-3 text-base wrap-anywhere whitespace-pre-line">
            {row.note || t("common.noNote")}
          </p>
          <dl className="space-y-3">
            {field(
              t("dimensions.purpose.plural"),
              <>
                <PurposeFlower mark={markLookup(purposes)(row.purposeId)} />
                <span className="min-w-0">{row.purposeName}</span>
              </>
            )}
            {field(t("dimensions.fundingSource.plural"), row.fundingSourceName)}
          </dl>
          <div className="mt-4 flex flex-col gap-1 border-t pt-2.5">
            <Button
              variant="ghost"
              size="lg"
              className="justify-start px-3"
              onClick={() => setIsEditing(true)}
            >
              <Pencil />
              {t("common.edit")}
            </Button>
            <ConfirmDialog
              trigger={
                <Button
                  variant="ghost"
                  size="lg"
                  className="justify-start px-3 text-destructive"
                >
                  <Trash2 />
                  {t("common.delete")}
                </Button>
              }
              title={t("transactions.deleteTitle")}
              description={
                row.note
                  ? t("transactions.deleteAmountWithNote", {
                      amount,
                      note: row.note,
                    })
                  : t("transactions.deleteAmount", { amount })
              }
              onConfirm={() => remove.mutateAsync(row.id)}
            />
          </div>
        </>
      )}
    </ResponsiveModal>
  );
}
