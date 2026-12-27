import Link from "next/link";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";

/** Back to the app from a page outside it. */
export function HomeLink({
  variant = "secondary",
}: {
  /** `default` where it is the only thing to do. */
  variant?: "default" | "secondary";
}) {
  const t = useTranslations("app");
  return (
    <Link href="/dashboard" className={buttonVariants({ variant })}>
      {t("home")}
    </Link>
  );
}
