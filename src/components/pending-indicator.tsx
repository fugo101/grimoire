import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

/**
 * In a screen's place while there is nothing of it to show yet: its first
 * visit. It holds back for 200ms, so a screen that is nearly there does not
 * flash it.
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
