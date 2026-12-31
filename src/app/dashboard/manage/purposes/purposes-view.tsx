"use client";

import { NetworkNotice } from "@/components/network-notice";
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
  const query = useScreenQuery(purposesQueryOptions());

  return (
    <>
      <NetworkNotice of={[query]} saysSlow />
      <DimensionManager
        entries={query.data}
        isUpdating={query.isUpdating}
        copy={PURPOSE_COPY}
        schema={purposeSchema}
        create={createPurpose}
        update={updatePurpose}
        remove={deletePurpose}
      />
    </>
  );
}
