import { useTranslations } from "next-intl";
import { useDelayedPending } from "@/hooks/use-delayed-pending";
import { SLOW_MS } from "@/hooks/use-screen-query";
import { cn } from "@/lib/utils";

/**
 * Beside a button whose request is taking long: it is still on its way, so
 * there is nothing to press again. Mounted while empty, so that a screen reader
 * hears the words arrive.
 */
export function SlowNote({
  isWaiting,
  className,
}: {
  isWaiting: boolean;
  className?: string;
}) {
  const t = useTranslations("common.network");
  const isSlow = useDelayedPending(isWaiting, SLOW_MS);
  return (
    <p
      role="status"
      className={cn("text-[0.8125rem] leading-normal empty:hidden", className)}
    >
      {isSlow && t("slowRequest")}
    </p>
  );
}
