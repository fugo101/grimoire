"use client";

import { useTranslations } from "next-intl";
import { CenteredMessage } from "@/components/centered-message";
import { Button } from "@/components/ui/button";
import { useOffline } from "@/hooks/use-offline";
import { PublicShell } from "./public-shell";

/**
 * Segment-scoped, `/p`-specific copy — same reasoning as `not-found.tsx`.
 * Reloads the whole page rather than calling `reset()`: a data-fetch failure
 * here almost always means the request itself needs retrying, not just the
 * error boundary re-rendering with the same stale props.
 */
export default function PublicError() {
  const t = useTranslations();
  const offline = useOffline();
  return (
    <PublicShell>
      <CenteredMessage
        title={t("publicReport.error.title")}
        text={t(
          offline ? "common.toast.offline" : "publicReport.error.description"
        )}
      >
        <Button
          size="lg"
          className="text-[1.0625rem]"
          onClick={() => window.location.reload()}
        >
          {t("publicReport.error.reload")}
        </Button>
      </CenteredMessage>
    </PublicShell>
  );
}
