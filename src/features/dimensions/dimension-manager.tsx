"use client";

import { useCallback, useRef } from "react";
import { useTranslations } from "next-intl";
import { LoadingStatus } from "@/components/loading-status";
import { SectionHeading } from "@/components/section-heading";
import { Skeleton } from "@/components/ui/skeleton";
import { DimensionList } from "@/features/dimensions/dimension-list";
import { DimensionForm } from "@/features/dimensions/dimension-form";
import type {
  DimensionCopy,
  DimensionSchema,
} from "@/features/dimensions/dimension-copy";
import type { ActionState, DimensionOption } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * One dimension's management screen: the line to add an entry, then the list.
 * With room for two columns the list takes the left one and the line stands
 * beside it and stays in view.
 *
 * The two dimensions get their own route each rather than two tabs of one
 * screen, so nothing about the layout invites reading a Funding Source as a
 * kind of Purpose — which is precisely the confusion the tree created by
 * putting both in one list at different depths.
 */
export function DimensionManager({
  entries,
  isUpdating = false,
  copy,
  schema,
  create,
  update,
  remove,
}: {
  /** Undefined until they are known, which leaves only the list waiting. */
  entries: DimensionOption[] | undefined;
  /** While a save has made these wrong and the new ones are on their way. */
  isUpdating?: boolean;
  copy: DimensionCopy;
  schema: DimensionSchema;
  create: (input: { name: string }) => Promise<ActionState>;
  update: (id: string, input: { name: string }) => Promise<ActionState>;
  remove: (id: string) => Promise<ActionState>;
}) {
  const t = useTranslations(copy.namespace);
  const createRef = useRef<HTMLDivElement>(null);
  const focusNewName = useCallback(
    () => createRef.current?.querySelector("input")?.focus(),
    []
  );

  return (
    <div className="grid items-start gap-4 @min-[43rem]/manage:grid-cols-[minmax(0,1fr)_19rem]">
      {/* First in the DOM as on a phone; the grid moves it to the right. */}
      <div
        ref={createRef}
        className="panel @min-[43rem]/manage:sticky @min-[43rem]/manage:top-4 @min-[43rem]/manage:col-start-2 @min-[43rem]/manage:row-start-1"
      >
        <DimensionForm
          copy={copy}
          schema={schema}
          create={create}
          update={update}
        />
      </div>
      <section
        aria-busy={isUpdating}
        className={cn(
          "panel @min-[43rem]/manage:col-start-1 @min-[43rem]/manage:row-start-1",
          entries && isUpdating && "outdated"
        )}
      >
        {/* With nothing to count, the empty list says all there is to say. */}
        {entries?.length !== 0 && (
          <SectionHeading title={t("plural")} count={entries?.length ?? null} />
        )}
        <LoadingStatus isLoading={!entries} />
        {entries ? (
          <DimensionList
            entries={entries}
            copy={copy}
            schema={schema}
            create={create}
            update={update}
            remove={remove}
            onNoneAfter={focusNewName}
          />
        ) : (
          [7, 5, 8, 6].map((width) => (
            <p key={width} className="border-t py-3.5">
              <Skeleton style={{ width: `${width}em` }} />
            </p>
          ))
        )}
      </section>
    </div>
  );
}
