"use client";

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
  const { data: fundingSources } = useScreenQuery(fundingSourcesQueryOptions());

  return (
    <DimensionManager
      entries={fundingSources}
      copy={FUNDING_SOURCE_COPY}
      schema={fundingSourceSchema}
      create={createFundingSource}
      update={updateFundingSource}
      remove={deleteFundingSource}
    />
  );
}
