import { dehydrate } from "@tanstack/react-query";
import { PageFigures } from "@/components/page-figures";
import { getPurposes } from "@/lib/db/queries";
import { getQueryClient } from "@/lib/query-client";
import { purposesQueryOptions } from "@/lib/query-options";
import { requirePageSession } from "@/server/auth-guard";
import { isPageLoad } from "@/server/page-load";
import { PurposesView } from "./purposes-view";

export default async function PurposesPage() {
  await requirePageSession();

  const queryClient = getQueryClient();
  if (await isPageLoad()) {
    queryClient.setQueryData(
      purposesQueryOptions().queryKey,
      await getPurposes()
    );
  }

  return (
    <PageFigures state={dehydrate(queryClient)}>
      <PurposesView />
    </PageFigures>
  );
}
