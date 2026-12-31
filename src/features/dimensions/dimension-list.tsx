import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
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
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import { useLast } from "@/hooks/use-last";
import { dropFromCache } from "@/lib/cached-lists";
import type { ActionState, DimensionOption } from "@/lib/types";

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
  onNoneAfter,
}: {
  entries: DimensionOption[];
  copy: DimensionCopy;
  schema: DimensionSchema;
  create: (input: { name: string }) => Promise<ActionState>;
  update: (id: string, input: { name: string }) => Promise<ActionState>;
  remove: (id: string) => Promise<ActionState>;
  /** Where focus goes when the deleted line had none after it. */
  onNoneAfter: () => void;
}) {
  const [editing, setEditing] = useState<DimensionOption | null>(null);
  const edited = useLast(editing);
  const queryClient = useQueryClient();
  const t = useTranslations(copy.namespace);
  const tCommon = useTranslations("common");
  const listRef = useRef<HTMLUListElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  /** The place of a deleted line, until the list no longer has it. */
  const deletedAt = useRef<number | null>(null);
  // A Funding Source never has a mark.
  const marked = copy.queryKey === "purposes";

  const deleteEntry = useMutation({
    mutationFn: (id: string) => remove(id),
    onSuccess: async (result, id) => {
      if (!result.success) return;
      deletedAt.current = entries.findIndex((entry) => entry.id === id);
      await dropFromCache(queryClient, copy.queryKey, id);
      await invalidateDimension(queryClient, copy);
    },
  });

  // The button that was pressed leaves with its line: focus takes the next
  // line's. A frame later, after the question has closed.
  useEffect(() => {
    const at = deletedAt.current;
    if (at === null) return;
    deletedAt.current = null;
    requestAnimationFrame(() => {
      const next =
        listRef.current?.querySelectorAll<HTMLElement>("[data-delete]")[at];
      if (next) next.focus();
      else onNoneAfter();
    });
  }, [entries, onNoneAfter]);

  return (
    <>
      {entries.length === 0 ? (
        <EmptyNote title={t("emptyTitle")} text={t("emptyDescription")} />
      ) : (
        <ul ref={listRef}>
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-center gap-apart border-t py-[calc(var(--apart)/2)] last:pb-0"
            >
              {/* Flex, so the mark stays beside the first line of any name. */}
              <span className="flex min-w-0 flex-[1_0_40%] items-baseline font-[550] wrap-anywhere @max-[15rem]/manage:basis-[70%]">
                {marked && <PurposeMark id={entry.id} />}
                <span className="min-w-0">{entry.name}</span>
              </span>

              {/* Large text: the pair moves under the name, never past the edge. */}
              <div className="ml-auto flex flex-wrap gap-apart">
                <Button
                  aria-label={tCommon("editItem", { name: entry.name })}
                  onClick={() => setEditing(entry)}
                >
                  {tCommon("edit")}
                </Button>

                <ConfirmDialog
                  trigger={
                    <Button
                      removes
                      data-delete=""
                      aria-label={tCommon("deleteItem", { name: entry.name })}
                    >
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
        initialFocus={() => sheetRef.current?.querySelector("input") ?? true}
      >
        {edited && (
          <div ref={sheetRef}>
            <DimensionForm
              key={edited.id}
              copy={copy}
              schema={schema}
              create={create}
              update={update}
              defaultValues={edited}
              onSuccess={() => setEditing(null)}
            />
          </div>
        )}
      </ResponsiveModal>
    </>
  );
}
