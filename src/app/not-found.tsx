import { useTranslations } from "next-intl";
import { CenteredMessage } from "@/components/centered-message";
import { HomeLink } from "@/components/home-link";

export default function NotFound() {
  const t = useTranslations("app.notFound");
  return (
    <CenteredMessage title={t("title")} text={t("description")}>
      <HomeLink variant="default" />
    </CenteredMessage>
  );
}
