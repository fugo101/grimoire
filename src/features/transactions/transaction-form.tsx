import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarClock } from "lucide-react";
import { AmountField } from "@/components/amount-field";
import { SaveBar } from "@/components/save-bar";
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
import { transactionSchema } from "@/lib/schemas";
import { focusFirstInvalid } from "@/lib/focus-first-invalid";
import { formatTime } from "@/lib/format";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import { useFormatters } from "@/hooks/use-formatters";
import type { ActionError } from "@/i18n/keys";
import { toastSuccess } from "@/lib/toast";
import type { FundingSource } from "@/lib/db/schema";
import type { PurposeListItem } from "@/lib/types";

function nowLocalString() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

type TransactionFormProps = {
  purposes: PurposeListItem[];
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

  const emptyValues = {
    amount: 0,
    note: "",
    date: nowLocalString(),
    purposeId: "",
    fundingSourceId: "",
  };

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["transactions"] }),
      queryClient.invalidateQueries({ queryKey: ["overview"] }),
    ]);

  const form = useForm({
    defaultValues: {
      amount: defaultValues?.amount ?? 0,
      note: defaultValues?.note ?? "",
      date: defaultValues?.date?.slice(0, 16) ?? nowLocalString(),
      purposeId: defaultValues?.purposeId ?? "",
      fundingSourceId: defaultValues?.fundingSourceId ?? "",
    },
    validators: { onSubmit: transactionSchema },
    onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    onSubmit: async ({ value }) => {
      const result = defaultValues
        ? await updateTransaction(defaultValues.id, value)
        : await createTransaction(value);

      if (!result.success) {
        setServerError(result.error ?? null);
        return;
      }

      await invalidate();

      if (keepOpen.current) {
        // Keep both dimensions and the time, clear what changes per entry,
        // and stay open.
        // Entering a run of receipts is one flow, not N.
        form.setFieldValue("amount", 0);
        form.setFieldValue("note", "");
        setSavedOne(true);
        amountRef.current?.focus({ preventScroll: true });
        formRef.current?.scrollIntoView({ block: "start" });
        return;
      }

      form.reset(emptyValues);
      toastSuccess(t("common.saved"));
      onSuccess?.();
    },
  });

  const submit = (thenNext: boolean) => {
    keepOpen.current = thenNext;
    setServerError(null);
    setSavedOne(false);
    void form.handleSubmit().catch(() => showErrorToast());
  };

  return (
    <form
      ref={formRef}
      noValidate
      className="@container/form space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
    >
      {savedOne && (
        <p
          role="status"
          className="text-[0.9375rem] font-semibold text-muted-foreground"
        >
          {t("transactions.form.saved")}
        </p>
      )}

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
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowDate(true)}
              className="flex min-h-11 w-full items-center gap-1.5 rounded-lg text-left text-[0.9375rem] text-muted-foreground hover:bg-accent"
            >
              <CalendarClock className="size-5 shrink-0" />
              <span>
                {formatRelativeDay(field.state.value)},{" "}
                {formatTime(field.state.value)}
                {" · "}
                <span className="font-bold text-brand underline underline-offset-[0.2em]">
                  {t("transactions.form.changeDate")}
                </span>
              </span>
            </button>
          )
        }
      </form.Field>

      {serverError && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {errorMessage(serverError)}
        </p>
      )}

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <SaveBar>
            <SubmitButton isLoading={isSubmitting}>
              {isEdit ? t("common.update") : t("common.save")}
            </SubmitButton>
            {!isEdit && (
              <Button
                type="button"
                variant="outline"
                className="border-brand text-brand"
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
