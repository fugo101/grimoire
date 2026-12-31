import type { Metadata } from "next";
import { INSTALLED_APP_ICONS } from "@/lib/root-icons";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getFundingSources, getPurposes } from "@/lib/db/queries";
import { getQueryClient } from "@/lib/query-client";
import {
  fundingSourcesQueryOptions,
  purposesQueryOptions,
} from "@/lib/query-options";
import { requirePageSession } from "@/server/auth-guard";
import { DashboardShell } from "./dashboard-shell";

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  icons: INSTALLED_APP_ICONS,
};

/**
 * The check here covers only what this layout reads itself. It does not cover
 * the pages below, which are rendered independently of it, nor does it run
 * again when the client moves between them: every page calls
 * `requirePageSession()` on its own — see `src/server/auth-guard.ts`.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePageSession();

  const queryClient = getQueryClient();
  const [purposes, fundingSources] = await Promise.all([
    getPurposes(),
    getFundingSources(),
  ]);
  queryClient.setQueryData(purposesQueryOptions().queryKey, purposes);
  queryClient.setQueryData(
    fundingSourcesQueryOptions().queryKey,
    fundingSources
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      {/*
       * No Suspense boundary around the shell. React's server renderer
       * outlines a completed boundary this large (past `progressiveChunkSize`)
       * into hidden HTML revealed by a later script, and with a `null`
       * fallback every cold open painted blank until then (#197). The shell
       * reads its data without suspending — see `AddTransactionButton`.
       */}
      <DashboardShell>{children}</DashboardShell>
    </HydrationBoundary>
  );
}
