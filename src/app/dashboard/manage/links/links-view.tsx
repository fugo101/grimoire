"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { NetworkNotice } from "@/components/network-notice";
import { LoadingStatus } from "@/components/loading-status";
import { ResponsiveModal } from "@/components/responsive-modal";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { ShareLinkForm } from "@/features/share-links/share-link-form";
import {
  ShareLinkList,
  ShareLinkListSkeleton,
} from "@/features/share-links/share-link-list";
import { useScreenQuery } from "@/hooks/use-screen-query";
import { cn } from "@/lib/utils";
import {
  purposesQueryOptions,
  shareLinksQueryOptions,
} from "@/lib/query-options";

/**
 * The links, and one button to make another. The form is long enough to need a
 * sheet of its own, so unlike the two dimension screens it does not stand on
 * the page.
 */
export function LinksView() {
  const t = useTranslations("shareLinks");
  const purposesQuery = useScreenQuery(purposesQueryOptions());
  const linksQuery = useScreenQuery(shareLinksQueryOptions());
  const purposes = purposesQuery.data;
  const links = linksQuery.data;
  // What is saved here is put into the list at once, so the links are only in
  // doubt when they cannot be fetched. The names can be changed elsewhere.
  const isOutdated = purposesQuery.isUpdating || linksQuery.trouble !== null;
  const [creating, setCreating] = useState(false);
  const createButton = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLElement>(null);
  /** The links there were when the form opened. */
  const known = useRef(new Set<string>());

  const isLoading = !purposes || !links;

  /** The menu button of the link just made, if one was. */
  const newLinkButton = () =>
    Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[data-link]") ?? []
    )
      .find((card) => !known.current.has(card.dataset.link ?? ""))
      ?.querySelector<HTMLElement>("[data-more]");

  return (
    <section ref={listRef}>
      <NetworkNotice of={[linksQuery, purposesQuery]} saysSlow />
      <div className="pl-inset">
        <SectionHeading
          title={t("allLinks")}
          count={isLoading ? null : links.length || undefined}
        >
          <ResponsiveModal
            open={creating}
            onOpenChange={(open) => {
              if (open) known.current = new Set(links?.map((link) => link.id));
              setCreating(open);
            }}
            title={t("createTitle")}
            kind="form"
            initialFocus={() => formRef.current?.querySelector("input") ?? true}
            finalFocus={() => newLinkButton() ?? true}
            trigger={
              // Which link is the new one is told from those there were.
              <Button
                ref={createButton}
                variant="accent"
                disabled={isLoading}
                aria-busy={isLoading}
                focusableWhenDisabled
              >
                <Plus aria-hidden />
                {t("createTitle")}
              </Button>
            }
          >
            <div ref={formRef}>
              <ShareLinkForm
                purposes={purposes ?? []}
                onSuccess={() => setCreating(false)}
              />
            </div>
          </ResponsiveModal>
        </SectionHeading>
      </div>
      <LoadingStatus isLoading={isLoading} />
      {isLoading ? (
        <ShareLinkListSkeleton />
      ) : (
        <div aria-busy={isOutdated} className={cn(isOutdated && "outdated")}>
          <ShareLinkList
            links={links}
            purposes={purposes}
            afterDelete={createButton}
          />
        </div>
      )}
    </section>
  );
}
