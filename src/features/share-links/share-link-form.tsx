import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { SaveBar } from "@/components/save-bar";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import type { ActionError } from "@/i18n/keys";
import { PurposeMultiPicker } from "@/features/dimensions/dimension-picker";
import { createShareLink, updateShareLink } from "@/server/share-links.actions";
import { shareLinkSchema, type ShareLinkFormValues } from "@/lib/schemas";
import { focusFirstInvalid } from "@/lib/focus-first-invalid";
import { toastSuccess } from "@/lib/toast";
import type { PurposeListItem } from "@/lib/types";

interface ShareLinkFormDefaults {
  id: string;
  name: string | null;
  code: string;
  purposeIds: string[];
}

export function ShareLinkForm({
  purposes,
  defaultValues,
  onSuccess,
}: {
  purposes: PurposeListItem[];
  defaultValues?: ShareLinkFormDefaults;
  onSuccess?: () => void;
}) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<ActionError | null>(null);
  const t = useTranslations();
  const errorMessage = useErrorMessage();
  const showErrorToast = useErrorToast();
  const formRef = useRef<HTMLFormElement>(null);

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
        return;
      }

      await queryClient.invalidateQueries({ queryKey: ["shareLinks"] });
      toastSuccess(t("common.saved"));
      onSuccess?.();
    },
  });

  return (
    <form
      ref={formRef}
      className="@container/form space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setServerError(null);
        void form.handleSubmit().catch(() => showErrorToast());
      }}
    >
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
            label={t("shareLinks.form.code")}
            placeholder={t("shareLinks.form.codePlaceholder")}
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

      {serverError && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {errorMessage(serverError)}
        </p>
      )}

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <SaveBar>
            <SubmitButton isLoading={isSubmitting}>
              {defaultValues ? t("common.update") : t("shareLinks.form.create")}
            </SubmitButton>
          </SaveBar>
        )}
      </form.Subscribe>
    </form>
  );
}
