import type { Metadata } from "next";
import { INSTALLED_APP_ICONS } from "@/lib/root-icons";
import { redirect } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getFundingSources, getPurposes } from "@/lib/db/queries";
import { getQueryClient } from "@/lib/query-client";
import {
  fundingSourcesQueryOptions,
  purposesQueryOptions,
} from "@/lib/query-options";
import { readSession } from "@/server/auth-guard";
import { DashboardShell } from "./dashboard-shell";

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  icons: INSTALLED_APP_ICONS,
};

/**
 * Replaces `src/proxy.ts` / `dashboard/route.tsx`'s `beforeLoad`. This is a
 * UX guard only — it keeps signed-out visitors off the screen, and (like
 * `beforeLoad`) also runs on every client-side navigation because the App
 * Router re-fetches this layout's RSC payload on navigation too. The actual
 * security boundary is `requireAuth`/`requireAuthForAction` on every
 * private Server Action and Route Handler — see `src/server/auth-guard.ts`.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await readSession();
  if (!admin) redirect("/login");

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
       * reads its data without suspending — see `FloatingAddTransaction`.
       */}
      <DashboardShell>{children}</DashboardShell>
    </HydrationBoundary>
  );
}
