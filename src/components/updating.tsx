"use client";

import { useTranslations } from "next-intl";
import { useDelayedPending } from "@/hooks/use-delayed-pending";
import type { Trouble } from "@/hooks/use-screen-query";

/**
 * The words above a figure, which say "Đang tải…" once the figure has been out
 * of date for a moment, that the network is slow, or that it could not be fetched. They keep their room meanwhile, however many lines that
 * is, so nothing moves. What holds the figures has the `outdated` class for as
 * long.
 */
export function FigureLabel({
  isUpdating,
  trouble = null,
  children,
}: {
  isUpdating: boolean;
  trouble?: Trouble;
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const isLate = useDelayedPending(isUpdating);
  const isStuck = trouble === "failed" || trouble === "offline";
  const saysSo = isLate || isStuck;
  return (
    <span className="grid *:[grid-area:1/1]">
      <span className={saysSo ? "invisible" : undefined}>{children}</span>
      {saysSo && (
        <span>
          {t(
            isStuck
              ? "notUpdated"
              : trouble === "slow"
                ? "updatingSlowly"
                : "updating"
          )}
        </span>
      )}
    </span>
  );
}
