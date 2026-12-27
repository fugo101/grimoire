import { useState } from "react";
import { useTranslations } from "next-intl";
import { Pencil, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { EmptyNote } from "@/components/empty-note";
import { ResponsiveModal } from "@/components/responsive-modal";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  DimensionForm,
  invalidateDimension,
} from "@/features/dimensions/dimension-form";
import type {
  DimensionCopy,
  DimensionSchema,
} from "@/features/dimensions/dimension-copy";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import { useLast } from "@/hooks/use-last";
import type { ActionState } from "@/lib/types";

/** `mark` is what a Purpose has and a Funding Source never does. */
export type DimensionEntry = { id: string; name: string; mark?: number };

/**
 * A flat list of one dimension's entries, each renameable and deletable.
 *
 * Flat is the whole change: no tree to build, no chevrons, no collapse state,
 * no indentation budget to spend on a fourth level, and no "this row has N
 * children" warning on delete — a Purpose has no children, and the only reason
 * a delete is ever refused now is that transactions still point at it, which
 * the server answers with a message of its own.
 */
export function DimensionList({
  entries,
  copy,
  schema,
  create,
  update,
  remove,
}: {
  entries: DimensionEntry[];
  copy: DimensionCopy;
  schema: DimensionSchema;
  create: (input: { name: string }) => Promise<ActionState>;
  update: (id: string, input: { name: string }) => Promise<ActionState>;
  remove: (id: string) => Promise<ActionState>;
}) {
  const [editing, setEditing] = useState<DimensionEntry | null>(null);
  const edited = useLast(editing);
  const queryClient = useQueryClient();
  const t = useTranslations(copy.namespace);
  const tCommon = useTranslations("common");
  const errorMessage = useErrorMessage();
  const toastError = useErrorToast();

  const deleteEntry = useMutation({
    mutationFn: (id: string) => remove(id),
    onSuccess: async (result) => {
      if (!result.success) {
        toastError(errorMessage(result.error));
        return;
      }
      await invalidateDimension(queryClient, copy);
    },
  });

  return (
    <>
      {entries.length === 0 ? (
        <EmptyNote title={t("emptyTitle")} text={t("emptyDescription")} />
      ) : (
        <ul>
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-center gap-x-2 border-b py-1 book:gap-x-3 book:py-1.5"
            >
              {entry.mark !== undefined && (
                <PurposeFlower mark={entry.mark} className="size-7.5" />
              )}
              <span className="min-w-0 flex-[1_1_7rem] font-figure text-lg leading-snug font-[540] tracking-figure wrap-anywhere">
                {entry.name}
              </span>

              {/* Large text: the pair moves under the name, never past the edge. */}
              <div className="ml-auto flex gap-2 book:gap-3">
                <Button
                  variant="ghost"
                  aria-label={tCommon("editItem", { name: entry.name })}
                  onClick={() => setEditing(entry)}
                  className="px-2 text-brand book:px-3"
                >
                  <Pencil className="max-book:hidden" />
                  {tCommon("edit")}
                </Button>

                <ConfirmDialog
                  trigger={
                    <Button
                      variant="ghost"
                      aria-label={tCommon("deleteItem", { name: entry.name })}
                      className="px-2 text-muted-foreground book:px-3"
                    >
                      <Trash2 className="max-book:hidden" />
                      {tCommon("delete")}
                    </Button>
                  }
                  title={t("deleteTitle")}
                  description={t("deleteConfirm", { name: entry.name })}
                  onConfirm={() => deleteEntry.mutateAsync(entry.id)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {/*
       * Editing opens a modal rather than replacing the row in place. Inline
       * editing swapped a one-line row for a two-row form, so the list jumped
       * and everything below it moved while you were reading it.
       */}
      <ResponsiveModal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={t("editTitle")}
        kind="form"
      >
        {edited && (
          <DimensionForm
            key={edited.id}
            copy={copy}
            schema={schema}
            create={create}
            update={update}
            defaultValues={edited}
            onSuccess={() => setEditing(null)}
          />
        )}
      </ResponsiveModal>
    </>
  );
}
