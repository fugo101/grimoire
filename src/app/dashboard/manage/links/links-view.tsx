"use client";

import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { ResponsiveModal } from "@/components/responsive-modal";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { ShareLinkForm } from "@/features/share-links/share-link-form";
import { ShareLinkList } from "@/features/share-links/share-link-list";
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
  const { data: purposes } = useSuspenseQuery(purposesQueryOptions());
  const { data: links } = useSuspenseQuery(shareLinksQueryOptions());
  const [creating, setCreating] = useState(false);

  return (
    <section>
      <SectionHeading title={t("allLinks")} count={links.length || undefined}>
        <ResponsiveModal
          open={creating}
          onOpenChange={setCreating}
          title={t("createTitle")}
          kind="form"
          trigger={
            <Button
              size="lg"
              variant="outline"
              className="book:px-4 book:text-[0.9375rem] border-brand px-3 text-sm text-brand"
            >
              <Plus />
              {t("createTitle")}
            </Button>
          }
        >
          <ShareLinkForm
            purposes={purposes}
            onSuccess={() => setCreating(false)}
          />
        </ResponsiveModal>
      </SectionHeading>
      <ShareLinkList links={links} purposes={purposes} />
    </section>
  );
}
