"use client";

import { DimensionManager } from "@/features/dimensions/dimension-manager";
import { FUNDING_SOURCE_COPY } from "@/features/dimensions/dimension-copy";
import { fundingSourceSchema } from "@/lib/schemas";
import { useScreenQuery } from "@/hooks/use-screen-query";
import { useTroubleNotice } from "@/hooks/use-trouble-notice";
import { fundingSourcesQueryOptions } from "@/lib/query-options";
import {
  createFundingSource,
  deleteFundingSource,
  updateFundingSource,
} from "@/server/funding-sources.actions";

export function FundingSourcesView() {
  const query = useScreenQuery(fundingSourcesQueryOptions());
  useTroubleNotice(query);

  return (
    <DimensionManager
      entries={query.data}
      isUpdating={query.isUpdating}
      copy={FUNDING_SOURCE_COPY}
      schema={fundingSourceSchema}
      create={createFundingSource}
      update={updateFundingSource}
      remove={deleteFundingSource}
    />
  );
}
