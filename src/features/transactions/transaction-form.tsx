import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { AmountField } from "@/components/amount-field";
import { useUnsavedGuard } from "@/components/responsive-modal";
import { SaveBar, SHEET_FORM, SheetFields } from "@/components/save-bar";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import {
  FundingSourcePicker,
  PurposePicker,
} from "@/features/dimensions/dimension-picker";
import {
  createTransaction,
  updateTransaction,
} from "@/server/transactions.actions";
import { mergeInCache } from "@/lib/cached-lists";
import { markOutdated } from "@/lib/mark-outdated";
import { transactionSchema } from "@/lib/schemas";
import { focusFirstInvalid } from "@/lib/focus-first-invalid";
import { formatTime } from "@/lib/format";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import { useFormatters } from "@/hooks/use-formatters";
import type { ActionError } from "@/i18n/keys";
import { toastSuccess } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { FundingSource, Purpose } from "@/lib/db/schema";
import type { ActionState } from "@/lib/types";

const nameOf = (options: { id: string; name: string }[], id: string) =>
  options.find((option) => option.id === id)?.name;

function nowLocalString() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

type TransactionFormProps = {
  purposes: Purpose[];
  fundingSources: FundingSource[];
  defaultValues?: {
    id: string;
    amount: number;
    note: string;
    date: string;
    purposeId: string;
    fundingSourceId: string;
  };
  onSuccess?: () => void;
};

/**
 * Ordered by what you know when you open this: the amount, then what it was
 * for, then where it came from. Time collapses to a line of text because it is
 * "now" on almost every entry — as a full field it cost a slot and pushed the
 * save button down.
 *
 * The fast path is: type the amount, tap a Purpose, tap a Funding Source,
 * Save. Every option is on screen and one tap away, and the buttons stay in
 * reach at the foot of the sheet however many Purposes there are.
 */
export function TransactionForm({
  purposes,
  fundingSources,
  defaultValues,
  onSuccess,
}: TransactionFormProps) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<ActionError | null>(null);
  const t = useTranslations();
  const errorMessage = useErrorMessage();
  const showErrorToast = useErrorToast();
  const { formatRelativeDay } = useFormatters();
  const [showDate, setShowDate] = useState(false);
  const [savedOne, setSavedOne] = useState(false);
  const isEdit = Boolean(defaultValues);

  /*
   * Not `autoFocus`: that focuses while the mobile sheet is still sliding up
   * with the field near the bottom of the screen, so iOS pans the page to
   * reveal it and leaves the sheet's top — this field included — scrolled off
   * screen once the slide ends. `preventScroll` stops that pan. A layout
   * effect still runs inside the tap that opened the sheet, which is what
   * lets iOS raise the keyboard at all. Seen on a real iPhone (ADR-0007).
   */
  const amountRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  // Set once the entry is stored. The sheet still takes a moment to slide away
  // with everything in it live, and a second press then must not store another.
  const stored = useRef(false);
  useLayoutEffect(() => {
    if (!isEdit) amountRef.current?.focus({ preventScroll: true });
  }, [isEdit]);

  /**
   * A ref, not state: `onSubmit` is a closure created during render, so a state
   * value set immediately before calling submit() would still read as its
   * previous value inside that closure. The ref is read at call time. Every
   * submit sets it, so a refused "save and next" leaves nothing behind for the
   * plain save that follows.
   */
  const keepOpen = useRef(false);

  /**
   * What the form started from, and starts from again after "save and next".
   * State rather than worked out on each render, where "now" would move under
   * it and make an untouched form look edited a minute later.
   */
  const [start, setStart] = useState(() => ({
    amount: defaultValues?.amount ?? 0,
    note: defaultValues?.note ?? "",
    date: defaultValues?.date?.slice(0, 16) ?? nowLocalString(),
    purposeId: defaultValues?.purposeId ?? "",
    fundingSourceId: defaultValues?.fundingSourceId ?? "",
  }));

  const form = useForm({
    defaultValues: start,
    validators: { onSubmit: transactionSchema },
    onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    onSubmit: async ({ value }) => {
      const result = defaultValues
        ? await updateTransaction(defaultValues.id, value)
        : await createTransaction(value);

      if (!result.success) {
        setServerError(result.error ?? null);
        if (isTransactionGone(result)) void invalidateTransactions(queryClient);
        return;
      }

      if (defaultValues)
        await mergeInCache(queryClient, "transactions", {
          id: defaultValues.id,
          ...value,
          purposeName: nameOf(purposes, value.purposeId),
          fundingSourceName: nameOf(fundingSources, value.fundingSourceId),
        });
      await invalidateTransactions(queryClient);

      if (keepOpen.current) {
        // Keep both dimensions and the time, clear what changes per entry,
        // and stay open.
        // Entering a run of receipts is one flow, not N.
        const next = { ...value, amount: 0, note: "" };
        setStart(next);
        form.reset(next);
        setSavedOne(true);
        amountRef.current?.focus({ preventScroll: true });
        // Whichever of the two scrolls (`SheetFields`).
        const element = formRef.current;
        element?.firstElementChild?.scrollTo(0, 0);
        element?.closest("[data-sheet-body]")?.scrollTo(0, 0);
        return;
      }

      stored.current = true;
      toastSuccess(t("common.saved"));
      onSuccess?.();
    },
  });

  useUnsavedGuard(
    useStore(form.store, (state) => !state.isDefaultValue),
    useStore(form.store, (state) => state.isSubmitting)
  );

  const submit = (thenNext: boolean) => {
    // Enter in the note reaches here even while the button is unavailable, and
    // a second submit would store the payment twice.
    if (form.state.isSubmitting || stored.current) return;
    keepOpen.current = thenNext;
    setServerError(null);
    setSavedOne(false);
    void form.handleSubmit().catch(() => showErrorToast());
  };

  return (
    <form
      ref={formRef}
      noValidate
      className={cn("@container/form", SHEET_FORM)}
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
    >
      <SheetFields>
        {/* Always there: a screen reader only announces a change to a region it
          already knows. */}
        <p
          role="status"
          className="mb-3.5 rounded-lg bg-secondary px-3.5 py-2.5 text-small font-semibold text-brand empty:hidden"
        >
          {savedOne && t("transactions.form.saved")}
        </p>

        <div className={purposes.length > 9 ? "space-y-2" : "space-y-3.5"}>
          <form.Field name="amount">
            {(field) => (
              <AmountField
                field={field}
                label={t("transactions.form.amount")}
                ref={amountRef}
              />
            )}
          </form.Field>

          <form.Field name="note">
            {(field) => (
              <TextField
                field={field}
                label={t("transactions.form.note")}
                grows
                autoComplete="off"
                // Not "what was it spent on?" — that is the Purpose question right
                // below, and asking it twice in a row, once for free text and once
                // for a choice, would be a distinction without a difference.
                placeholder={t("transactions.form.notePlaceholder")}
              />
            )}
          </form.Field>

          {/*
           * Two independent choices, in the order they are usually known: what the
           * money went on, then which pot it came out of. Neither constrains the
           * other — that independence is the entire point of the model (ADR-0001).
           */}
          <form.Field name="purposeId">
            {(field) => (
              <PurposePicker
                options={purposes}
                value={field.state.value}
                onChange={field.handleChange}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>

          <form.Field name="fundingSourceId">
            {(field) => (
              <FundingSourcePicker
                options={fundingSources}
                value={field.state.value}
                onChange={field.handleChange}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>

          <form.Field name="date">
            {(field) =>
              showDate || isEdit ? (
                <TextField
                  field={field}
                  label={t("transactions.form.date")}
                  type="datetime-local"
                  // Only once asked for: the button that had the focus is gone.
                  autoFocus={!isEdit}
                />
              ) : (
                <Button className="w-full" onClick={() => setShowDate(true)}>
                  {t("transactions.form.changeDate", {
                    when: `${formatRelativeDay(field.state.value)}, ${formatTime(field.state.value)}`,
                  })}
                </Button>
              )
            }
          </form.Field>
        </div>
      </SheetFields>

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <SaveBar
            error={serverError && errorMessage(serverError)}
            isSaving={isSubmitting}
          >
            <SubmitButton
              // The two share a line up to 135% text on a small phone: with the
              // keyboard up a second line is a field's worth of room.
              className={isEdit ? undefined : "flex-[1_1_4.5rem]!"}
              isLoading={isSubmitting}
              loadingText={t("common.saving")}
            >
              {isEdit ? t("common.update") : t("common.save")}
            </SubmitButton>
            {!isEdit && (
              <Button
                className="flex-[1_1_8rem]!"
                disabled={isSubmitting}
                onClick={() => submit(true)}
              >
                {t("transactions.form.saveAndNext")}
              </Button>
            )}
          </SaveBar>
        )}
      </form.Subscribe>
    </form>
  );
}

/** What a write to a transaction makes out of date, whichever sheet made it. */
export function invalidateTransactions(
  queryClient: ReturnType<typeof useQueryClient>
): Promise<unknown> {
  return markOutdated(queryClient, "transactions", "overview");
}

/**
 * Whether a write was refused because the transaction no longer exists, deleted
 * on another device since this list was drawn. The list is then wrong as well,
 * and has to be fetched again although nothing was saved.
 */
export function isTransactionGone(result: ActionState): boolean {
  return result.error?.key === "errors.transactions.notFound";
}
