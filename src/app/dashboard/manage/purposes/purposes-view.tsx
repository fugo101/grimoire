"use client";

import { PendingIndicator } from "@/components/pending-indicator";
import { DimensionManager } from "@/features/dimensions/dimension-manager";
import { PURPOSE_COPY } from "@/features/dimensions/dimension-copy";
import { purposeSchema } from "@/lib/schemas";
import { useScreenQuery } from "@/hooks/use-screen-query";
import { purposesQueryOptions } from "@/lib/query-options";
import {
  createPurpose,
  deletePurpose,
  updatePurpose,
} from "@/server/purposes.actions";

export function PurposesView() {
  const { data: purposes } = useScreenQuery(purposesQueryOptions());

  if (!purposes) return <PendingIndicator />;
  return (
    <DimensionManager
      entries={purposes}
      copy={PURPOSE_COPY}
      schema={purposeSchema}
      create={createPurpose}
      update={updatePurpose}
      remove={deletePurpose}
    />
  );
}
