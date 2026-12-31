"use client";

import { useTranslations } from "next-intl";
import { useDelayedPending } from "@/hooks/use-delayed-pending";

/**
 * The words above a figure, which say "Đang tải…" once the figure has been out
 * of date for a moment. They keep their room meanwhile, however many lines that
 * is, so nothing moves. What holds the figures has the `outdated` class for as
 * long.
 */
export function FigureLabel({
  isUpdating,
  children,
}: {
  isUpdating: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const saysSo = useDelayedPending(isUpdating);
  return (
    <span className="grid *:[grid-area:1/1]">
      <span className={saysSo ? "invisible" : undefined}>{children}</span>
      {saysSo && <span>{t("updating")}</span>}
    </span>
  );
}
