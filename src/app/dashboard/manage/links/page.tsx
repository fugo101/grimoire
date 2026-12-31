import { dehydrate } from "@tanstack/react-query";
import { PageFigures } from "@/components/page-figures";
import { getPurposes, getShareLinks } from "@/lib/db/queries";
import { getQueryClient } from "@/lib/query-client";
import {
  purposesQueryOptions,
  shareLinksQueryOptions,
} from "@/lib/query-options";
import { requirePageSession } from "@/server/auth-guard";
import { isPageLoad } from "@/server/page-load";
import { LinksView } from "./links-view";

export default async function LinksPage() {
  await requirePageSession();

  const queryClient = getQueryClient();
  if (await isPageLoad()) {
    const [purposes, links] = await Promise.all([
      getPurposes(),
      getShareLinks(),
    ]);
    queryClient.setQueryData(purposesQueryOptions().queryKey, purposes);
    queryClient.setQueryData(shareLinksQueryOptions().queryKey, links);
  }

  return (
    <PageFigures state={dehydrate(queryClient)}>
      <LinksView />
    </PageFigures>
  );
}
