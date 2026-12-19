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
    <p className="pt-4 text-center text-xs text-muted-foreground">
      {t("version", { version })}
    </p>
  );
}
