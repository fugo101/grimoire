"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "@tanstack/react-form";
import { SlowNote } from "@/components/slow-note";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { ThemeButton } from "@/components/theme-button";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import type { ActionError } from "@/i18n/keys";
import { focusFirstInvalid } from "@/lib/focus-first-invalid";
import { loginSchema } from "@/lib/schemas";
import { login } from "@/server/auth.actions";

export function LoginForm() {
  const t = useTranslations("login");
  const router = useRouter();
  const [serverError, setServerError] = useState<ActionError | null>(null);
  const errorMessage = useErrorMessage();
  const showErrorToast = useErrorToast();
  const formRef = useRef<HTMLFormElement>(null);
  /** Signed in, and the dashboard is on its way. */
  const [isEntering, startEntering] = useTransition();

  const form = useForm({
    defaultValues: { username: "", password: "" },
    validators: { onSubmit: loginSchema },
    onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    onSubmit: async ({ value }) => {
      const result = await login(value);
      if (!result.success) {
        setServerError(result.error ?? null);
        return;
      }
      // The Set-Cookie from the action above is already in the jar by the
      // time this runs. `refresh()` (not just `push`) is what makes sure
      // the dashboard's own session check sees it rather than a
      // Router-cached RSC payload from before sign-in — same reasoning as
      // the sign-out flow in `dashboard-shell.tsx`.
      startEntering(() => {
        router.push("/dashboard");
        router.refresh();
      });
    },
  });

  return (
    <main className="mx-auto grid min-h-svh w-full max-w-[31rem] content-center gap-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pr-[max(var(--gutter),env(safe-area-inset-right))] pb-[calc(1.25rem+env(safe-area-inset-bottom))] pl-[max(var(--gutter),env(safe-area-inset-left))]">
      <form
        ref={formRef}
        // For a submit that comes before the script does: the browser then
        // sends the form itself, and its default is to put the fields in the
        // address.
        method="post"
        className="panel wrap-anywhere"
        onSubmit={(e) => {
          e.preventDefault();
          if (form.state.isSubmitting || isEntering) return;
          setServerError(null);
          void form.handleSubmit().catch(() => showErrorToast());
        }}
      >
        <h1
          translate="no"
          className="text-[1.875rem] font-[730] tracking-[-0.04em]"
        >
          Grimoire
        </h1>
        <p className="mt-1 mb-6 text-muted-foreground">{t("description")}</p>

        <div className="space-y-4">
          <form.Field name="username">
            {(field) => (
              <TextField
                field={field}
                label={t("username")}
                autoComplete="username"
                autoCapitalize="off"
                spellCheck={false}
              />
            )}
          </form.Field>
          <form.Field name="password">
            {(field) => (
              <TextField
                field={field}
                label={t("password")}
                type="password"
                autoComplete="current-password"
              />
            )}
          </form.Field>
        </div>
        {/* Mounted while empty, so a screen reader hears the words arrive. */}
        <p
          role="alert"
          className="font-semibold text-destructive not-empty:mt-4"
        >
          {serverError && errorMessage(serverError)}
        </p>

        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <>
              <SubmitButton
                className="mt-6 w-full"
                isLoading={isSubmitting || isEntering}
              >
                {t("submit")}
              </SubmitButton>
              <SlowNote
                isWaiting={isSubmitting || isEntering}
                className="mt-3"
              />
            </>
          )}
        </form.Subscribe>
      </form>
      {/* The dashboard's own theme choice is out of reach while signed out. */}
      <ThemeButton className="justify-self-center" />
    </main>
  );
}
