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
 * The one way to add a transaction, reachable from every dashboard screen: a
 * disc at the end of the phone's bottom bar, a button in the desktop rail.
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
          aria-label={t("add")}
          className="fixed right-3.5 bottom-[calc(0.625rem+env(safe-area-inset-bottom))] z-40 size-13 rounded-full p-0 outline-offset-3 max-[24rem]:right-2.5 book:static book:shrink-0 book:self-center book:border-foil book:bg-card book:text-brand book:hover:shadow-[0_0_0_0.2rem_var(--accent)] spread:w-full book:dark:border-transparent book:dark:bg-primary book:dark:text-primary-foreground"
        >
          <span className="contents book:grid book:size-7.5 book:place-items-center book:rounded-full book:bg-primary book:text-primary-foreground">
            <Plus className="size-6.5 book:size-5" />
          </span>
          <span className="hidden spread:inline">{t("add")}</span>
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
