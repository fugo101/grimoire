import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import type { Trouble } from "@/hooks/use-screen-query";

const NOTICE = "network";
const WORST_FIRST = ["offline", "failed", "slow"] as const;

/**
 * Tells the reader that the screen's figures are late or could not be fetched,
 * with a button to ask again where that is of use. One notice for all of a
 * screen's queries. It goes by itself once they are there.
 */
export function useTroubleNotice(
  ...queries: { trouble: Trouble; retry: () => unknown }[]
) {
  const t = useTranslations("common.network");
  const trouble =
    WORST_FIRST.find((kind) => queries.some((q) => q.trouble === kind)) ?? null;

  const retry = useRef(() => {});
  useEffect(() => {
    retry.current = () => {
      for (const query of queries) if (query.trouble) query.retry();
    };
  });

  useEffect(() => {
    if (!trouble) {
      toast.close(NOTICE);
      return;
    }
    toast.add({
      id: NOTICE,
      title: t(`${trouble}.title`),
      description: t(`${trouble}.text`),
      type: trouble === "failed" ? "error" : "info",
      timeout: 0,
      actionProps:
        trouble === "slow"
          ? undefined
          : { children: t("retry"), onClick: () => retry.current() },
    });
  }, [trouble, t]);
  useEffect(() => () => toast.close(NOTICE), []);
}
