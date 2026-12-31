"use client";

import { NetworkNotice } from "@/components/network-notice";
import { DimensionManager } from "@/features/dimensions/dimension-manager";
import { FUNDING_SOURCE_COPY } from "@/features/dimensions/dimension-copy";
import { fundingSourceSchema } from "@/lib/schemas";
import { useScreenQuery } from "@/hooks/use-screen-query";
import { fundingSourcesQueryOptions } from "@/lib/query-options";
import {
  createFundingSource,
  deleteFundingSource,
  updateFundingSource,
} from "@/server/funding-sources.actions";

export function FundingSourcesView() {
  const query = useScreenQuery(fundingSourcesQueryOptions());

  return (
    <>
      <NetworkNotice of={[query]} saysSlow />
      <DimensionManager
        entries={query.data}
        isUpdating={query.isUpdating}
        copy={FUNDING_SOURCE_COPY}
        schema={fundingSourceSchema}
        create={createFundingSource}
        update={updateFundingSource}
        remove={deleteFundingSource}
      />
    </>
  );
}
