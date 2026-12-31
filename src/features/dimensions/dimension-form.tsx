import { Fragment, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm, useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useUnsavedGuard } from "@/components/responsive-modal";
import { SaveBar, SHEET_FORM, SheetFields } from "@/components/save-bar";
import { SlowNote } from "@/components/slow-note";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import { mergeInCache } from "@/lib/cached-lists";
import { markOutdated } from "@/lib/mark-outdated";
import { focusFirstInvalid } from "@/lib/focus-first-invalid";
import { toastSuccess } from "@/lib/toast";
import type { ActionError } from "@/i18n/keys";
import type { ActionState } from "@/lib/types";
import type {
  DimensionCopy,
  DimensionSchema,
} from "@/features/dimensions/dimension-copy";

function isNameTaken(error: ActionError | null | undefined): boolean {
  return error?.key.endsWith(".errors.nameTaken") ?? false;
}

/**
 * Create or rename one entry of either dimension.
 *
 * A name and nothing else. The parent picker is gone with the hierarchy
 * (ADR-0001), which is most of what this form used to be: choosing where a
 * category sat, and being told when that choice was illegal.
 *
 * Purposes and Funding Sources share this component but never share a screen.
 * Everything that differs between them arrives in `copy` (whose `namespace`
 * picks the words) and the two actions, so the two dimensions cannot drift
 * into behaving differently — while the words on screen keep them plainly
 * distinct.
 */
export function DimensionForm({
  copy,
  schema,
  create,
  update,
  defaultValues,
  onSuccess,
}: {
  copy: DimensionCopy;
  schema: DimensionSchema;
  create: (input: { name: string }) => Promise<ActionState>;
  update: (id: string, input: { name: string }) => Promise<ActionState>;
  defaultValues?: { id: string; name: string };
  onSuccess?: () => void;
}) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<ActionError | null>(null);
  const t = useTranslations(copy.namespace);
  const tCommon = useTranslations("common");
  const errorMessage = useErrorMessage();
  const showErrorToast = useErrorToast();
  const formRef = useRef<HTMLFormElement>(null);

  const form = useForm({
    defaultValues: { name: defaultValues?.name ?? "" },
    validators: { onSubmit: schema },
    onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    onSubmit: async ({ value }) => {
      const result = defaultValues
        ? await update(defaultValues.id, value)
        : await create(value);

      if (!result.success) {
        setServerError(result.error ?? null);
        if (isNameTaken(result.error)) focusFirstInvalid(formRef.current);
        return;
      }

      if (defaultValues)
        await mergeInCache(queryClient, copy.queryKey, {
          id: defaultValues.id,
          ...schema.parse(value),
        });
      await invalidateDimension(queryClient, copy);
      // Renaming closes its sheet, which still shows the name on the way out.
      // Adding stays on the page, ready for the next name.
      if (!defaultValues) {
        form.reset({ name: "" });
        formRef.current?.querySelector("input")?.focus();
      }
      toastSuccess(tCommon("saved"));
      onSuccess?.();
    },
  });

  // Only the rename sheet has something to lose by closing.
  useUnsavedGuard(
    useStore(
      form.store,
      (state) =>
        defaultValues !== undefined && state.values.name !== defaultValues.name
    ),
    useStore(form.store, (state) => state.isSubmitting)
  );
  // A name in use is said at the name, anything else under the form.
  const taken = isNameTaken(serverError) ? serverError : null;
  const refused = taken ? null : serverError;

  const Fields = defaultValues ? SheetFields : Fragment;

  return (
    <form
      ref={formRef}
      className={defaultValues && SHEET_FORM}
      onSubmit={(e) => {
        e.preventDefault();
        if (form.state.isSubmitting) return;
        setServerError(null);
        void form.handleSubmit().catch(() => showErrorToast());
      }}
    >
      <Fields>
        <form.Field name="name">
          {(field) => (
            <TextField
              field={field}
              refusal={taken}
              onRefusalStale={() => setServerError(null)}
              label={t("nameLabel")}
              placeholder={t("question")}
              autoComplete="off"
            />
          )}
        </form.Field>

        {/* Mounted while empty, so a screen reader hears the words arrive. */}
        {!defaultValues && (
          <p
            role="alert"
            className="font-semibold text-destructive not-empty:mt-2"
          >
            {refused && errorMessage(refused)}
          </p>
        )}
      </Fields>

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) =>
          defaultValues ? (
            <SaveBar
              error={refused && errorMessage(refused)}
              isSaving={isSubmitting}
            >
              <SubmitButton isLoading={isSubmitting}>
                {tCommon("update")}
              </SubmitButton>
            </SaveBar>
          ) : (
            <>
              <SubmitButton className="mt-3 w-full" isLoading={isSubmitting}>
                {!isSubmitting && <Plus />}
                {t("createLabel")}
              </SubmitButton>
              <SlowNote isWaiting={isSubmitting} className="mt-3" />
            </>
          )
        }
      </form.Subscribe>
    </form>
  );
}

/**
 * Both dimensions' names render inside the transaction table and both roll up
 * into the overview, so writing to one has to clear more than its own list.
 * What else goes is declared per dimension in `dimension-copy.ts` — Purposes
 * additionally clear `shareLinks`, since a link's scope is made of them.
 *
 * Exported so the list's delete path invalidates exactly the same set. The two
 * paths used to spell the keys out separately, which is a natural place for
 * them to drift.
 */
export function invalidateDimension(
  queryClient: ReturnType<typeof useQueryClient>,
  copy: DimensionCopy
): Promise<unknown> {
  return markOutdated(queryClient, copy.queryKey, ...copy.invalidates);
}
