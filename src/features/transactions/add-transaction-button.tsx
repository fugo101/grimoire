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
 * the end of the phone's bar, in the header on a desktop. Solid and not glass:
 * it is the action, and stays the strongest sign on the screen.
 *
 * It is the only part of the shell that reads data, and it uses `useQuery`, which
 * does not suspend, so the shell needs no Suspense boundary: the layout's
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
        <Button variant="accent" size="dock" aria-label={t("add")}>
          <Plus
            aria-hidden
            className="size-7 desk:size-5 @max-[18rem]/dock:size-6.5"
          />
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
