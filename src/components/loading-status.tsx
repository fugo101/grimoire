import { useTranslations } from "next-intl";

/**
 * Says to a screen reader that a screen has none of its figures yet; to the eye
 * the bars in their places say it. Outside whatever is `aria-busy`, which keeps
 * what is in it quiet.
 */
export function LoadingStatus({ isLoading }: { isLoading: boolean }) {
  const t = useTranslations("common");
  return (
    <p role="status" className="sr-only">
      {isLoading && t("loadingData")}
    </p>
  );
}
