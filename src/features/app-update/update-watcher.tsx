"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { isNewVersionAvailable, subscribeNewVersion } from "@/lib/version-skew";
import {
  decideUpdateAction,
  hasTypedInput,
  isModalOpen,
} from "./update-decision";

/**
 * Mounted by the dashboard shell only: the Public Report and the login page
 * rely on `deploymentId`'s hard navigation alone and never reload under the
 * reader.
 *
 * Nothing here fetches. The flag is raised by `fetchJson` when a response's
 * `X-App-Version` differs from this bundle's, and the request that carried it
 * is TanStack Query's own refetch-on-focus — resuming the home-screen app is
 * the trigger.
 *
 * It decides once, when the flag rises. If it chose the toast it does not
 * reload later when the sheet closes: that would wipe the "saved" toast. The
 * next navigation hard-reloads through `deploymentId` anyway.
 */
export function UpdateWatcher() {
  const t = useTranslations("common.newVersion");
  const queryClient = useQueryClient();
  const raised = useSyncExternalStore(
    subscribeNewVersion,
    isNewVersionAvailable,
    () => false
  );
  const handled = useRef(false);

  useEffect(() => {
    if (!raised || handled.current) return;
    handled.current = true;

    const action = decideUpdateAction({
      modalOpen: isModalOpen(),
      typedInput: hasTypedInput(),
      mutating: queryClient.isMutating(),
    });
    if (action === "reload") {
      window.location.reload();
      return;
    }
    toast.add({
      title: t("title"),
      type: "info",
      // 0 = never auto-dismiss: the admin may be mid-form for minutes.
      timeout: 0,
      priority: "high",
      actionProps: {
        children: t("reload"),
        onClick: () => window.location.reload(),
      },
    });
  }, [raised, queryClient, t]);

  return null;
}
