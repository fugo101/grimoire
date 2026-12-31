import { useRef, useState } from "react";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import { ExternalLink, MoreHorizontal } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CopyButton } from "@/components/copy-button";
import { EmptyNote } from "@/components/empty-note";
import { Skeleton } from "@/components/ui/skeleton";
import { Button, ButtonLink } from "@/components/ui/button";
import { Switch, SwitchLabel } from "@/components/ui/switch";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import { ShareLinkRecord } from "@/features/share-links/share-link-record";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import { markOutdated } from "@/lib/mark-outdated";
import type { ShareLinkWithPurposes } from "@/lib/db/queries";
import { shareLinksQueryOptions } from "@/lib/query-options";
import type { DimensionOption } from "@/lib/types";
import { toggleShareLinkEnabled } from "@/server/share-links.actions";

// The grid of a link, which holds its place before it is known as well.
const CARD =
  "mb-gap grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 panel @min-[43rem]/manage:grid-cols-[minmax(0,1fr)_auto_auto] @min-[43rem]/manage:items-center";
const PURPOSES =
  "col-span-full flex flex-wrap items-baseline gap-x-4 gap-y-1.5 text-small @min-[43rem]/manage:row-start-2 @min-[43rem]/manage:border-t @min-[43rem]/manage:pt-3.5";
const TOOLS =
  "col-span-full flex flex-wrap gap-apart border-t pt-3 @max-[21rem]/manage:grid @max-[21rem]/manage:grid-cols-2 @max-[21rem]/manage:gap-y-4 @max-[15rem]/manage:grid-cols-1 @min-[43rem]/manage:col-[2/3] @min-[43rem]/manage:row-start-1 @min-[43rem]/manage:border-0 @min-[43rem]/manage:pt-0";

/** The three controls under a link share its width. */
const TOOL = { className: "flex-auto" };

/**
 * Every link with what it shows and the three everyday actions in words:
 * switch it off, copy its address, open it. Renaming, a new code and deleting
 * are rare and live in the link's own sheet.
 */
export function ShareLinkList({
  links,
  purposes,
  afterDelete,
}: {
  links: ShareLinkWithPurposes[];
  purposes: DimensionOption[];
  /** Where focus goes once a link, and so its own button, is gone. */
  afterDelete?: React.RefObject<HTMLElement | null>;
}) {
  const [opened, setOpened] = useState<ShareLinkWithPurposes | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const deleted = useRef(false);
  const queryClient = useQueryClient();
  const t = useTranslations("shareLinks.list");
  const errorMessage = useErrorMessage();
  const toastError = useErrorToast();
  const linksKey = shareLinksQueryOptions().queryKey;

  const flip = (id: string) =>
    queryClient.setQueryData<ShareLinkWithPurposes[]>(linksKey, (current) =>
      current?.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l))
    );
  /** The links being switched, each on its own: two can be on their way. */
  const switching = useRef(new Set<string>());

  /**
   * Replaces useOptimistic + useTransition. Writing straight into the query
   * cache and flipping it back on failure gives the same instant toggle, but keeps
   * the optimistic value and the cached value as one thing instead of two that
   * can disagree.
   */
  const toggle = useMutation({
    mutationFn: (id: string) => toggleShareLinkEnabled(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: linksKey });
      flip(id);
    },
    onSuccess: (result, id) => {
      if (!result.success) {
        flip(id);
        toastError(errorMessage(result.error));
      }
    },
    onError: (_err, id) => {
      flip(id);
      toastError();
    },
    onSettled: (_result, _err, id) => {
      switching.current.delete(id);
      // The last one out: a list fetched before then would undo the others.
      if (switching.current.size === 0)
        return markOutdated(queryClient, ...linksKey);
    },
  });

  return (
    <>
      {links.length === 0 && (
        <div className="panel">
          <EmptyNote title={t("emptyTitle")} text={t("emptyDescription")} />
        </div>
      )}
      <ul>
        {links.map((link) => {
          const name = link.name || link.code;
          const path = `/p/${link.code}` as Route;
          const state = link.enabled ? t("enabled") : t("disabled");
          return (
            <li key={link.id} data-link={link.id} className={CARD}>
              <div className="min-w-0 wrap-anywhere">
                <h3>{name}</h3>
                <p className="text-small break-all text-muted-foreground select-all">
                  {path}
                </p>
              </div>

              <Button
                size="icon"
                data-more=""
                aria-label={t("more", { name })}
                aria-haspopup="dialog"
                className="@min-[43rem]/manage:col-start-3 @min-[43rem]/manage:row-start-1"
                onClick={(event) => {
                  opener.current = event.currentTarget;
                  deleted.current = false;
                  setOpened(link);
                }}
              >
                <MoreHorizontal aria-hidden />
              </Button>

              <ul className={PURPOSES}>
                {purposes
                  .filter(({ id }) => link.purposeIds.includes(id))
                  .map((purpose) => (
                    <li
                      key={purpose.id}
                      className="flex min-w-0 items-baseline wrap-anywhere"
                    >
                      <PurposeMark id={purpose.id} />
                      <span className="min-w-0">{purpose.name}</span>
                    </li>
                  ))}
              </ul>

              <div className={TOOLS}>
                <SwitchLabel className="flex-auto @max-[21rem]/manage:col-span-full @min-[43rem]/manage:mr-3">
                  {state}
                  <Switch
                    checked={link.enabled}
                    aria-label={t("toggleItem", { state, name })}
                    // Not `disabled`, which would drop the focus from under
                    // whoever just pressed it.
                    onCheckedChange={() => {
                      if (switching.current.has(link.id)) return;
                      switching.current.add(link.id);
                      toggle.mutate(link.id);
                    }}
                  />
                </SwitchLabel>
                <CopyButton
                  text={() => window.location.origin + path}
                  label={t("copyItem", { name })}
                  copiedLabel={t("copiedItem", { name })}
                  {...TOOL}
                />
                <ButtonLink
                  href={path}
                  prefetch={false}
                  target="_blank"
                  rel="noopener"
                  aria-label={t("open", { name })}
                  {...TOOL}
                >
                  <ExternalLink aria-hidden />
                  {t("openShort")}
                </ButtonLink>
              </div>
            </li>
          );
        })}
      </ul>
      <ShareLinkRecord
        link={opened}
        purposes={purposes}
        onClose={() => setOpened(null)}
        onDeleted={() => {
          deleted.current = true;
        }}
        finalFocus={() =>
          (deleted.current ? afterDelete?.current : opener.current) ?? true
        }
      />
    </>
  );
}

/** The links before they are known: two, on the grid of the real ones. */
export function ShareLinkListSkeleton() {
  return [0, 1].map((i) => (
    <div key={i} className={CARD}>
      <div className="min-w-0">
        <p className="text-[1.0625rem] leading-[1.36]">
          <Skeleton className="w-[9em]" />
        </p>
        <p className="text-small">
          <Skeleton className="w-[8em]" />
        </p>
      </div>
      <Skeleton className="size-9 rounded-full @min-[43rem]/manage:col-start-3 @min-[43rem]/manage:row-start-1" />
      <p className={PURPOSES}>
        <span>
          <Skeleton className="w-[10em]" />
        </span>
      </p>
      <div className={TOOLS}>
        <span className="flex-auto self-center text-[0.8125rem] leading-normal @max-[21rem]/manage:col-span-full @min-[43rem]/manage:mr-3">
          <Skeleton className="w-[8em]" />
        </span>
        <Skeleton className="h-9 w-28 flex-auto rounded-full @max-[21rem]/manage:w-auto" />
        <Skeleton className="h-9 w-20 flex-auto rounded-full @max-[21rem]/manage:w-auto" />
      </div>
    </div>
  ));
}
