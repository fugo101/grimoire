import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useErrorToast } from "@/hooks/use-error-toast";

/** Copies `text` and says so in place, where the eye already is. */
export function CopyButton({
  text,
  label,
  className,
}: {
  text: () => string;
  /** Which of several copy buttons this is, for assistive technology. */
  label: string;
  className?: string;
}) {
  const t = useTranslations("shareLinks.list");
  const showErrorToast = useErrorToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text());
    } catch {
      showErrorToast();
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      variant="ghost"
      aria-label={copied ? undefined : label}
      onClick={handleCopy}
      className={className}
    >
      {copied ? <Check /> : <Copy />}
      <span role="status">{copied ? t("copied") : t("copy")}</span>
    </Button>
  );
}
