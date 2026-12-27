import Link from "next/link";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";

/** Back to the app from a page outside it. */
export function HomeLink({
  variant = "link",
}: {
  /** `default` where it is the only thing to do. */
  variant?: "default" | "link";
}) {
  const t = useTranslations("app");
  return (
    <Link href="/dashboard" className={buttonVariants({ variant, size: "lg" })}>
      {t("home")}
    </Link>
  );
}
