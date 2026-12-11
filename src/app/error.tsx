"use client";

import { useTranslations } from "next-intl";
import { CenteredMessage } from "@/components/centered-message";
import { useOffline } from "@/hooks/use-offline";

/**
 * Segment error boundary — must be a Client Component. Covers everything
 * under the root layout except the layout itself (see global-error.tsx for
 * that case). Replaces `__root.tsx`'s `RootError`.
 */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations();
  const offline = useOffline();
  return (
    <CenteredMessage title={t("app.error.title")}>
      <span className="block">
        {t(offline ? "common.toast.offline" : "app.error.description")}
      </span>
      <button type="button" onClick={reset} className="mt-2 text-sm underline">
        {t("app.error.retry")}
      </button>
    </CenteredMessage>
  );
}
