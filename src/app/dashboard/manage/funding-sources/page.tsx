import { dehydrate } from "@tanstack/react-query";
import { PageFigures } from "@/components/page-figures";
import { getFundingSources } from "@/lib/db/queries";
import { getQueryClient } from "@/lib/query-client";
import { fundingSourcesQueryOptions } from "@/lib/query-options";
import { requirePageSession } from "@/server/auth-guard";
import { isPageLoad } from "@/server/page-load";
import { FundingSourcesView } from "./funding-sources-view";

export default async function FundingSourcesPage() {
  await requirePageSession();

  const queryClient = getQueryClient();
  if (await isPageLoad()) {
    queryClient.setQueryData(
      fundingSourcesQueryOptions().queryKey,
      await getFundingSources()
    );
  }

  return (
    <PageFigures state={dehydrate(queryClient)}>
      <FundingSourcesView />
    </PageFigures>
  );
}
