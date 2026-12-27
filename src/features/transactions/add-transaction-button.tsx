import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveModal } from "@/components/responsive-modal";
import { TransactionForm } from "@/features/transactions/transaction-form";
import {
  fundingSourcesQueryOptions,
  purposesQueryOptions,
} from "@/lib/query-options";

/**
 * The one way to add a transaction, reachable from every dashboard screen: at
 * the end of the phone's bottom bar, in the header on a desktop.
 *
 * It is the only part of the shell that reads data, and it uses `useQuery`, not
 * `useSuspenseQuery`, so the shell needs no Suspense boundary: the layout's
 * hydrated cache always holds both dimensions on a real render, and in the one
 * moment it does not — right after sign-out's `queryClient.removeQueries()`,
 * while the shell is still mounted mid-redirect — the button simply is not
 * drawn.
 *
 * A boundary here, or around the whole shell as the layout used to have, is
 * not free even when nothing suspends. React's server renderer outlines a
 * *completed* boundary of more than 500 bytes once the flushed HTML passes
 * `progressiveChunkSize` (12.8 kB): its content goes out hidden and a script
 * reveals it later. The shell's boundary had a `null` fallback, so every cold
 * open painted a blank page until that script ran (#197).
 */
export function AddTransactionButton() {
  const t = useTranslations("transactions");
  const [open, setOpen] = useState(false);
  const { data: purposes } = useQuery(purposesQueryOptions());
  const { data: fundingSources } = useQuery(fundingSourcesQueryOptions());
  if (!purposes || !fundingSources) return null;

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={setOpen}
      title={t("add")}
      kind="form"
      trigger={
        <Button
          variant="default"
          aria-label={t("add")}
          className="max-desk:fixed max-desk:right-[calc(0.65rem+env(safe-area-inset-right))] max-desk:bottom-[calc(0.5rem+env(safe-area-inset-bottom))] max-desk:z-40 max-desk:size-12 max-desk:p-0"
        >
          <Plus aria-hidden className="size-6.5 desk:size-5" />
          <span className="max-desk:hidden">{t("add")}</span>
        </Button>
      }
    >
      <TransactionForm
        purposes={purposes}
        fundingSources={fundingSources}
        onSuccess={() => setOpen(false)}
      />
    </ResponsiveModal>
  );
}
