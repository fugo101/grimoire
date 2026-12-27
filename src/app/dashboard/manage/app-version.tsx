import { useTranslations } from "next-intl";
import { getAppVersion } from "@/lib/app-version";

/**
 * "Grimoire v2.7.1", small and muted. Rendered in the Manage area only — the
 * admin's own settings corner — so the Public Report and the login page never
 * carry it. Renders nothing when the build did not inline a version, rather
 * than "Grimoire v".
 */
export function AppVersion() {
  const t = useTranslations("dashboard.manage");
  const version = getAppVersion();
  if (!version) return null;
  return (
    <p className="before:border-foil after:border-foil mt-11 flex items-center justify-center gap-2 text-[0.8125rem] text-muted-foreground before:w-7 before:border-b after:w-7 after:border-b">
      {t("version", { version })}
    </p>
  );
}
