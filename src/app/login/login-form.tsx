"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "@tanstack/react-form";
import { Logo } from "@/components/logo";
import { SubmitButton } from "@/components/submit-button";
import { TextField } from "@/components/text-field";
import { ThemeToggle } from "@/components/theme-toggle";
import { useThemePreference } from "@/app/theme-context";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useErrorToast } from "@/hooks/use-error-toast";
import type { ActionError } from "@/i18n/keys";
import { focusFirstInvalid } from "@/lib/focus-first-invalid";
import { loginSchema } from "@/lib/schemas";
import { login } from "@/server/auth.actions";

/** The app's mark inside the seal's rings: 48 strokes, every sixth longer. */
function Crest() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto mb-3 w-26 text-brand [@media(max-height:44rem)]:w-16"
    >
      <svg viewBox="-55 -55 110 110" fill="none" className="stroke-foil">
        <circle r="42" />
        <circle r="45" />
        {Array.from({ length: 48 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 7.5})`}
            d={`M0-47V-${i % 6 ? 49 : 54}`}
          />
        ))}
      </svg>
      <Logo className="absolute inset-[19%]" />
    </div>
  );
}

/** The one screen where the book is closed, so it is drawn as the cover. */
export function LoginForm() {
  const t = useTranslations("login");
  const themePreference = useThemePreference();
  const router = useRouter();
  const [serverError, setServerError] = useState<ActionError | null>(null);
  const errorMessage = useErrorMessage();
  const showErrorToast = useErrorToast();
  const formRef = useRef<HTMLFormElement>(null);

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
      // `dashboard/layout.tsx`'s `readSession()` sees it rather than a
      // Router-cached RSC payload from before sign-in — same reasoning as
      // the sign-out flow in `dashboard-shell.tsx`.
      router.push("/dashboard");
      router.refresh();
    },
  });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col justify-center px-4 py-8 max-[22rem]:px-2 max-[22rem]:py-3 [@media(max-height:44rem)]:py-3">
      <form
        ref={formRef}
        className="relative border border-foil bg-cover px-[clamp(1.5rem,6vw,3rem)] py-10 wrap-anywhere before:pointer-events-none before:absolute before:inset-2 before:border-3 before:border-double before:border-foil [@media(max-height:44rem)]:py-6"
        onSubmit={(e) => {
          e.preventDefault();
          setServerError(null);
          void form.handleSubmit().catch(() => showErrorToast());
        }}
      >
        <Crest />
        <h1
          translate="no"
          className="text-center text-[min(2rem,12vw)] font-[630] tracking-[-0.05em]"
        >
          Grimoire
        </h1>
        <p className="mt-2 mb-6 text-center text-balance text-muted-foreground [@media(max-height:44rem)]:mb-3">
          {t("description")}
        </p>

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
          {serverError && (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {errorMessage(serverError)}
            </p>
          )}
        </div>

        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <SubmitButton
              size="lg"
              className="mt-6.5 w-full"
              isLoading={isSubmitting}
            >
              {t("submit")}
            </SubmitButton>
          )}
        </form.Subscribe>
      </form>
      {/* The dashboard's own theme choice is out of reach while signed out. */}
      <ThemeToggle themePreference={themePreference} className="mt-5" />
    </main>
  );
}
