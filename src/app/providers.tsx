"use client";

import { useLayoutEffect, useMemo } from "react";
import { defaultGlassTheme, LiquiThemeProvider } from "@liqui-design/glass";
import { QueryClientProvider } from "@tanstack/react-query";
import { z } from "zod";
import { getQueryClient } from "@/lib/query-client";
import { Toaster } from "@/components/ui/toast";
import { followDeviceTheme, type ThemePreference } from "@/lib/theme";
import { matchPhoneTextSize } from "@/lib/text-size";
import { useRootScale } from "@/hooks/use-root-scale";

/**
 * Zod probes for JIT support by running `new Function("")` inside a try/catch.
 * Under this app's CSP (`script-src` without `'unsafe-eval'`, see
 * `src/proxy.ts`) the probe throws, Zod swallows it and falls back to its
 * non-JIT validators — nothing breaks — but the browser still reports a
 * `securitypolicyviolation` for the attempt. Zod documents exactly this in
 * `zod/v4/core/util.cjs`, and `jitless` is its own answer: skip the probe.
 *
 * Declaring it here rather than in `src/lib/schemas.ts` keeps it client-only.
 * The server has no CSP and no reason to give up the faster compiled path, and
 * `schemas.ts` is imported by both.
 *
 * This is not a performance change disguised as a CSP fix: JIT is unavailable
 * on the client either way. All this removes is the violation report — which
 * matters, because one permanent entry in the console is how a real violation
 * later goes unnoticed.
 */
z.config({ jitless: true });

export function Providers({
  theme,
  children,
}: {
  /** The stored choice as the server last read it. */
  theme: ThemePreference;
  children: React.ReactNode;
}) {
  const queryClient = getQueryClient();
  // Before the paint that shows what React did to <html>.
  useLayoutEffect(followDeviceTheme, [theme]);
  // For the page of a dead report link too, whose inline script never runs.
  useLayoutEffect(matchPhoneTextSize, []);

  // liqui's corners are numbers of px, so they have to be told when the reader's
  // text size makes everything around them larger. The rest it leaves alone.
  const radiusScale = useRootScale();
  const liqui = useMemo(
    () => ({ glass: { ...defaultGlassTheme, radiusScale } }),
    [radiusScale]
  );

  return (
    <QueryClientProvider client={queryClient}>
      <LiquiThemeProvider theme={liqui}>
        <Toaster>{children}</Toaster>
      </LiquiThemeProvider>
    </QueryClientProvider>
  );
}
