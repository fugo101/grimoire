import { useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink, MoreHorizontal } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CopyButton } from "@/components/copy-button";
import { EmptyNote } from "@/components/empty-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import { ShareLinkRecord } from "@/features/share-links/share-link-record";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import type { ShareLinkWithPurposes } from "@/lib/db/queries";
import { shareLinksQueryOptions } from "@/lib/query-options";
import type { PurposeListItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toggleShareLinkEnabled } from "@/server/share-links.actions";

/**
 * Every link with what it shows and the three everyday actions in words:
 * switch it off, copy its address, open it. Renaming, a new code and deleting
 * are rare and live in the link's own sheet.
 */
export function ShareLinkList({
  links,
  purposes,
}: {
  links: ShareLinkWithPurposes[];
  purposes: PurposeListItem[];
}) {
  const [opened, setOpened] = useState<ShareLinkWithPurposes | null>(null);
  const queryClient = useQueryClient();
  const t = useTranslations("shareLinks.list");
  const errorMessage = useErrorMessage();
  const toastError = useErrorToast();
  const linksKey = shareLinksQueryOptions().queryKey;

  /**
   * Replaces useOptimistic + useTransition. Writing straight into the query
   * cache and rolling back on failure gives the same instant toggle, but keeps
   * the optimistic value and the cached value as one thing instead of two that
   * can disagree.
   */
  const toggle = useMutation({
    mutationFn: (id: string) => toggleShareLinkEnabled(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: linksKey });
      const previous =
        queryClient.getQueryData<ShareLinkWithPurposes[]>(linksKey);
      queryClient.setQueryData<ShareLinkWithPurposes[]>(linksKey, (current) =>
        current?.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l))
      );
      return { previous };
    },
    onSuccess: (result, _id, ctx) => {
      if (!result.success) {
        if (ctx?.previous) queryClient.setQueryData(linksKey, ctx.previous);
        toastError(errorMessage(result.error));
      }
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(linksKey, ctx.previous);
      toastError();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: linksKey }),
  });

  const action =
    "gap-1.5 px-1 text-brand max-[23rem]:px-0 max-[23rem]:text-[0.8125rem] book:px-2.5";

  return (
    <>
      {links.length === 0 && (
        <EmptyNote title={t("emptyTitle")} text={t("emptyDescription")} />
      )}
      <ul>
        {links.map((link) => {
          const name = link.name || link.code;
          const path = `/p/${link.code}`;
          return (
            <li
              key={link.id}
              className="book:flex book:py-4.5 items-center gap-x-4 border-b pt-4 pb-2"
            >
              <div className="min-w-0 flex-1">
                <h3 className="font-figure tracking-figure text-lg leading-snug font-[540] wrap-anywhere">
                  {name}
                </h3>
                <p className="text-[0.9375rem] break-all text-muted-foreground select-all">
                  {path}
                </p>
                <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                  {purposes
                    .filter(({ id }) => link.purposeIds.includes(id))
                    .map((purpose) => (
                      <li
                        key={purpose.id}
                        className="flex max-w-full items-center gap-1.5"
                      >
                        <PurposeFlower mark={purpose.mark} className="size-5" />
                        <span className="min-w-0 wrap-anywhere">
                          {purpose.name}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>

              <div className="book:mt-0 book:gap-1.5 mt-1.5 flex flex-wrap items-center justify-between gap-0.5">
                <label className="flex min-h-11 min-w-27 cursor-pointer items-center gap-2 text-sm font-bold max-[23rem]:min-w-24 max-[23rem]:gap-1.5 max-[23rem]:text-[0.8125rem]">
                  <Switch
                    checked={link.enabled}
                    aria-label={name}
                    disabled={toggle.isPending}
                    onCheckedChange={() => toggle.mutate(link.id)}
                  />
                  {link.enabled ? t("enabled") : t("disabled")}
                </label>
                <CopyButton
                  text={() => window.location.origin + path}
                  label={t("copyItem", { name })}
                  className={action}
                />
                <a
                  href={path}
                  target="_blank"
                  rel="noopener"
                  aria-label={t("open", { name })}
                  className={cn(buttonVariants({ variant: "ghost" }), action)}
                >
                  <ExternalLink />
                  {t("openShort")}
                </a>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("more", { name })}
                  aria-haspopup="dialog"
                  className="text-muted-foreground"
                  onClick={() => setOpened(link)}
                >
                  <MoreHorizontal />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <ShareLinkRecord
        link={opened}
        purposes={purposes}
        onClose={() => setOpened(null)}
      />
    </>
  );
}
