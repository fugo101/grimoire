import { useTranslations } from "next-intl";
import { Ornament } from "@/components/ornament";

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
      className="mt-[clamp(2rem,18dvh,12rem)] animate-in text-center delay-200 duration-200 fade-in-0 fill-mode-both"
    >
      <Ornament className="mx-auto mb-4 h-5.5 w-20 text-brand" />
      <p className="font-figure text-2xl font-[540] tracking-figure">
        {t("loadingData")}
      </p>
    </div>
  );
}
