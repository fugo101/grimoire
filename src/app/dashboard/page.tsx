import { dehydrate } from "@tanstack/react-query";
import { PageFigures } from "@/components/page-figures";
import { getCurrentMonth } from "@/lib/format";
import { getQueryClient } from "@/lib/query-client";
import { overviewQueryOptions } from "@/lib/query-options";
import { readOverviewSearch } from "@/lib/search-params";
import { requirePageSession } from "@/server/auth-guard";
import { isPageLoad } from "@/server/page-load";
import { getOverview } from "@/server/overview.queries";
import { OverviewView } from "./overview-view";

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePageSession();

  const queryClient = getQueryClient();
  if (await isPageLoad()) {
    const raw = await searchParams;
    const { month: parsedMonth } = readOverviewSearch(raw);
    const month = parsedMonth ?? getCurrentMonth();
    // Calls the plain function directly rather than fetching `/api/overview` —
    // fetching here would be a self-fetch from this server back to itself. See
    // `src/lib/query-options.ts`'s header comment.
    const data = await getOverview(month);
    queryClient.setQueryData(overviewQueryOptions(month).queryKey, data);
  }

  return (
    <PageFigures state={dehydrate(queryClient)}>
      <OverviewView />
    </PageFigures>
  );
}
