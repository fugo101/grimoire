import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useUnsavedGuard } from "@/components/responsive-modal";
import { SaveBar, SHEET_FORM, SheetFields } from "@/components/save-bar";
import { cn } from "@/lib/utils";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import type { ActionError } from "@/i18n/keys";
import { PurposeMultiPicker } from "@/features/dimensions/dimension-picker";
import { createShareLink, updateShareLink } from "@/server/share-links.actions";
import { putInCache } from "@/lib/cached-lists";
import { markOutdated } from "@/lib/mark-outdated";
import { shareLinkSchema, type ShareLinkFormValues } from "@/lib/schemas";
import { focusFirstInvalid } from "@/lib/focus-first-invalid";
import { toastSuccess } from "@/lib/toast";
import type { DimensionOption } from "@/lib/types";

interface ShareLinkFormDefaults {
  id: string;
  name: string | null;
  code: string;
  purposeIds: string[];
}

/** Ticking a Purpose off and on again is no edit, whatever order it leaves. */
export function isLinkEdited(
  value: ShareLinkFormValues,
  initial: ShareLinkFormValues
): boolean {
  return (
    value.name !== initial.name ||
    value.code !== initial.code ||
    value.purposeIds.length !== initial.purposeIds.length ||
    value.purposeIds.some((id) => !initial.purposeIds.includes(id))
  );
}

/**
 * A refusal that is about one field belongs at that field; any other is said
 * by the save bar.
 */
export function placeRefusal(error: ActionError | null): {
  code: ActionError | null;
  bar: ActionError | null;
} {
  return error?.key === "errors.shareLinks.codeTaken"
    ? { code: error, bar: null }
    : { code: null, bar: error };
}

export function ShareLinkForm({
  purposes,
  defaultValues,
  onSuccess,
}: {
  purposes: DimensionOption[];
  defaultValues?: ShareLinkFormDefaults;
  onSuccess?: () => void;
}) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<ActionError | null>(null);
  const t = useTranslations();
  const errorMessage = useErrorMessage();
  const showErrorToast = useErrorToast();
  const formRef = useRef<HTMLFormElement>(null);
  // Set once the entry is stored. The sheet still takes a moment to slide away
  // with everything in it live, and a second press then must not store another.
  const stored = useRef(false);

  const initialValues: ShareLinkFormValues = {
    name: defaultValues?.name ?? "",
    code: defaultValues?.code ?? "",
    purposeIds: defaultValues?.purposeIds ?? [],
  };

  const form = useForm({
    defaultValues: initialValues,
    validators: { onSubmit: shareLinkSchema },
    onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    onSubmit: async ({ value }) => {
      const result = defaultValues
        ? await updateShareLink(defaultValues.id, value)
        : await createShareLink(value);

      if (!result.success) {
        setServerError(result.error ?? null);
        if (placeRefusal(result.error ?? null).code) {
          focusFirstInvalid(formRef.current);
        }
        return;
      }

      stored.current = true;
      if (result.link) await putInCache(queryClient, "shareLinks", result.link);
      await markOutdated(queryClient, "shareLinks");
      toastSuccess(t("common.saved"));
      onSuccess?.();
    },
  });

  useUnsavedGuard(
    useStore(form.store, (state) => isLinkEdited(state.values, initialValues)),
    useStore(form.store, (state) => state.isSubmitting)
  );
  const refusal = placeRefusal(serverError);

  return (
    <form
      ref={formRef}
      className={cn("@container/form", SHEET_FORM)}
      onSubmit={(e) => {
        e.preventDefault();
        if (form.state.isSubmitting || stored.current) return;
        setServerError(null);
        void form.handleSubmit().catch(() => showErrorToast());
      }}
    >
      <SheetFields className="space-y-4">
        <form.Field name="name">
          {(field) => (
            <TextField
              field={field}
              label={t("shareLinks.form.name")}
              placeholder={t("shareLinks.form.namePlaceholder")}
              autoComplete="off"
            />
          )}
        </form.Field>
        <form.Field name="code">
          {(field) => (
            <TextField
              field={field}
              refusal={refusal.code}
              onRefusalStale={() => setServerError(null)}
              label={t("shareLinks.form.code")}
              placeholder={t(
                defaultValues
                  ? "shareLinks.form.codeKeepPlaceholder"
                  : "shareLinks.form.codePlaceholder"
              )}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          )}
        </form.Field>

        {/*
         * Purposes only. A link's scope is one-dimensional by decision
         * (ADR-0002): its readers see every Funding Source of what is ticked
         * here, which is what keeps the permission model small enough to verify
         * by reading it.
         */}
        {purposes.length > 0 ? (
          <form.Field name="purposeIds">
            {(field) => (
              <PurposeMultiPicker
                label={t("shareLinks.form.purposes")}
                options={purposes}
                value={field.state.value}
                onChange={field.handleChange}
                errors={field.state.meta.errors}
              />
            )}
          </form.Field>
        ) : (
          <p className="text-muted-foreground">
            {t("shareLinks.form.noPurposes")}
          </p>
        )}
      </SheetFields>

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <SaveBar
            error={refusal.bar && errorMessage(refusal.bar)}
            isSaving={isSubmitting}
          >
            <SubmitButton isLoading={isSubmitting}>
              {defaultValues ? t("common.update") : t("shareLinks.form.create")}
            </SubmitButton>
          </SaveBar>
        )}
      </form.Subscribe>
    </form>
  );
}
