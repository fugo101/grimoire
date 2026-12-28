import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";

/** Back to the app from a page outside it. */
export function HomeLink({
  variant = "glass",
}: {
  /** `accent` where it is the only thing to do. */
  variant?: "accent" | "glass";
}) {
  const t = useTranslations("app");
  return (
    <ButtonLink href="/dashboard" variant={variant}>
      {t("home")}
    </ButtonLink>
  );
}
