"use client";

import { useTranslations } from "next-intl";
import { CenteredMessage } from "@/components/centered-message";
import { HomeLink } from "@/components/home-link";
import { Button } from "@/components/ui/button";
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
    <CenteredMessage
      title={t("app.error.title")}
      text={t(offline ? "common.toast.offline" : "app.error.description")}
    >
      <Button variant="default" onClick={reset}>
        {t("app.error.retry")}
      </Button>
      <HomeLink />
    </CenteredMessage>
  );
}
