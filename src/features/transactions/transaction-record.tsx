import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import {
  TransactionForm,
  invalidateTransactions,
  isTransactionGone,
} from "@/features/transactions/transaction-form";
import { useFormatters } from "@/hooks/use-formatters";
import { useLast } from "@/hooks/use-last";
import { useOpenState } from "@/hooks/use-open-state";
import type { FundingSource, Purpose } from "@/lib/db/schema";
import { dropFromCache } from "@/lib/cached-lists";
import { formatTime } from "@/lib/format";
import { toastSuccess } from "@/lib/toast";
import type { TransactionTableRow } from "@/lib/types";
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
  onChanged,
  finalFocus,
}: {
  row: TransactionTableRow | null;
  purposes: Purpose[];
  fundingSources: FundingSource[];
  onClose: () => void;
  /** It was saved or removed, and the sheet is done with. */
  onChanged: (deleted: boolean) => void;
  finalFocus: () => HTMLElement | true;
}) {
  const t = useTranslations();
  const { formatRelativeDay, formatVND } = useFormatters();
  const row = useLast(openRow);
  const [isEditing, setIsEditing] = useOpenState(openRow !== null, false);

  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: string) => deleteTransaction(id),
    onSuccess: async (result, id) => {
      if (!result.success) {
        if (isTransactionGone(result)) void invalidateTransactions(queryClient);
        return;
      }
      await dropFromCache(queryClient, "transactions", id);
      await invalidateTransactions(queryClient);
      toastSuccess(t("transactions.deleted"));
      onChanged(true);
    },
  });

  if (!row) return null;
  const amount = formatVND(row.amount);
  const field = (label: string, value: React.ReactNode) => (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-t py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="ml-auto text-right font-[550]">{value}</dd>
    </div>
  );

  return (
    <ResponsiveModal
      open={openRow !== null}
      onOpenChange={(open) => !open && onClose()}
      title={
        isEditing ? (
          t("transactions.editTitle")
        ) : (
          // As wide as the header leaves it, so the figure can be sized to fit:
          // large, on one line, whatever the digits and the text size.
          <span className="@container block w-screen max-w-full">
            {/* A digit is about 0.6em wide, so the longer the figure the
                smaller the share of the width each size step may take. */}
            <span
              className="block leading-[1.23] font-[715] tracking-[-0.04em] whitespace-nowrap"
              style={{
                fontSize: `min(1.75rem, ${160 / formatVND(row.amount).length}cqi)`,
              }}
            >
              {formatVND(row.amount)}
            </span>
          </span>
        )
      }
      kind={isEditing ? "form" : "plain"}
      finalFocus={finalFocus}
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
            onSuccess={() => onChanged(false)}
          />
        </div>
      ) : (
        <>
          <p className="text-muted-foreground">
            {formatRelativeDay(row.date)}, {formatTime(row.date)}
          </p>
          <p className="my-3 text-lg font-[550] whitespace-pre-line">
            {row.note || t("common.noNote")}
          </p>
          <dl className="mb-2">
            {field(
              t("dimensions.purpose.plural"),
              <>
                <PurposeMark id={row.purposeId} />
                {row.purposeName}
              </>
            )}
            {field(t("dimensions.fundingSource.plural"), row.fundingSourceName)}
          </dl>
          <div className="flex flex-wrap gap-apart">
            <Button
              variant="accent"
              className="flex-[1_1_7rem]"
              onClick={() => setIsEditing(true)}
            >
              {t("common.edit")}
            </Button>
            <ConfirmDialog
              trigger={
                <Button removes className="flex-[1_1_7rem]">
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
