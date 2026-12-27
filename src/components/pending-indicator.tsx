import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

/**
 * Shown while a route loader is in flight. Rendered by each of the App
 * Router's `loading.tsx` files (`dashboard/`, `dashboard/transactions/`,
 * `dashboard/manage/purposes/`, `dashboard/manage/funding-sources/`, `dashboard/manage/links/`) so the fallback
 * markup lives in exactly one place. It holds back for 200ms, so a screen that
 * is nearly there does not flash it.
 */
export function PendingIndicator() {
  const t = useTranslations("common");
  return (
    <div
      role="status"
      className="mx-auto my-[clamp(1rem,10vh,7rem)] flex max-w-[32rem] animate-in items-center gap-3 panel text-lg font-semibold delay-200 duration-200 fade-in-0 fill-mode-both"
    >
      <Loader2
        aria-hidden
        className="size-5 animate-spin motion-reduce:animate-none"
      />
      {t("loadingData")}
    </div>
  );
}
