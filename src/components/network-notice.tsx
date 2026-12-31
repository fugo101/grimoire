"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { Trouble } from "@/hooks/use-screen-query";

const WORST_FIRST = ["offline", "failed", "slow"] as const;

/**
 * At the head of a screen whose figures could not be fetched: what is wrong, and
 * a button to ask again. In the page and not over it, where it would cover the
 * month's name on a phone. One for all of a screen's queries, and it goes by
 * itself once they are there.
 *
 * A slow network is said by the words above the figure (`FigureLabel`), where
 * nothing has to move for it. A screen without such words sets `saysSlow`.
 */
export function NetworkNotice({
  of: queries,
  saysSlow = false,
}: {
  of: { trouble: Trouble; retry: () => Promise<{ isError: boolean }> }[];
  saysSlow?: boolean;
}) {
  const t = useTranslations("common.network");
  const tCommon = useTranslations("common");
  const button = useRef<HTMLButtonElement>(null);
  const trouble =
    WORST_FIRST.find((kind) => queries.some((q) => q.trouble === kind)) ?? null;
  /** What was wrong when it was asked again, for as long as that takes. */
  const [retrying, setRetrying] = useState<Trouble>(null);
  const kind = retrying ?? (trouble === "slow" && !saysSlow ? null : trouble);

  async function retry() {
    setRetrying(trouble);
    const answers = await Promise.all(
      queries.filter((q) => q.trouble !== null).map((q) => q.retry())
    );
    // If it worked the button goes, and the focus must not go with it.
    if (
      !answers.some((answer) => answer.isError) &&
      document.activeElement === button.current
    )
      button.current?.closest("main")?.focus({ preventScroll: true });
    setRetrying(null);
  }

  return (
    // Mounted while empty, so a screen reader hears the words arrive.
    <div role="status" className="print:hidden">
      {kind && (
        <div className="mb-gap flex flex-wrap items-center gap-x-4 gap-y-2.5 panel wrap-anywhere">
          <div className="min-w-0 flex-[1_1_12rem]">
            <p className="font-[650]">{t(`${kind}.title`)}</p>
            <p className="text-small text-muted-foreground">
              {/* Changed meanwhile, or a second failure would be silent. */}
              {retrying ? tCommon("updating") : t(`${kind}.text`)}
            </p>
          </div>
          {kind !== "slow" && (
            <Button
              ref={button}
              onClick={retry}
              disabled={retrying !== null}
              aria-busy={retrying !== null || undefined}
              focusableWhenDisabled
            >
              {retrying && <Spinner className="size-4" />}
              {t("retry")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
