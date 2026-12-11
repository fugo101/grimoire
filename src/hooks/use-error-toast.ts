import { useTranslations } from "next-intl";
import { toastError } from "@/lib/toast";
import { isOffline } from "./use-offline";

/**
 * An error toast with the catalog's title and a fallback for failures that
 * come without an `ActionError`. Read once at the top of a component, so the
 * returned function can be called from mutation callbacks.
 */
export function useErrorToast(): (message?: string | null) => void {
  const t = useTranslations("common.toast");
  return (message) =>
    toastError(
      t("errorTitle"),
      message || t(isOffline() ? "offline" : "retry")
    );
}
