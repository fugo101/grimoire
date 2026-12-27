"use client";

import { useTranslations } from "next-intl";
import { SectionHeading } from "@/components/section-heading";
import {
  DimensionList,
  type DimensionEntry,
} from "@/features/dimensions/dimension-list";
import { DimensionForm } from "@/features/dimensions/dimension-form";
import type {
  DimensionCopy,
  DimensionSchema,
} from "@/features/dimensions/dimension-copy";
import type { ActionState } from "@/lib/types";

/**
 * One dimension's management screen: the list, which is what one comes to look
 * at, then the line to add to it. On a wide screen the line stands beside the
 * list and stays in view.
 *
 * The two dimensions get their own route each rather than two tabs of one
 * screen, so nothing about the layout invites reading a Funding Source as a
 * kind of Purpose — which is precisely the confusion the tree created by
 * putting both in one list at different depths.
 */
export function DimensionManager({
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
  const t = useTranslations(copy.namespace);

  return (
    <div className="grid grid-cols-1 items-start gap-6 book:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] book:gap-[clamp(2rem,4vw,4rem)]">
      <section>
        {/* With nothing to count, the empty list says all there is to say. */}
        {entries.length > 0 && (
          <SectionHeading title={t("plural")} count={entries.length} />
        )}
        <DimensionList
          entries={entries}
          copy={copy}
          schema={schema}
          create={create}
          update={update}
          remove={remove}
        />
      </section>
      <div className="book:sticky book:top-6">
        <DimensionForm
          copy={copy}
          schema={schema}
          create={create}
          update={update}
        />
      </div>
    </div>
  );
}
