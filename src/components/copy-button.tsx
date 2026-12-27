import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useErrorToast } from "@/hooks/use-error-toast";

/** Copies `text` and says so in place, where the eye already is. */
export function CopyButton({
  text,
  label,
  copiedLabel,
  className,
}: {
  text: () => string;
  /**
   * Which of several copy buttons this is, for assistive technology. Both
   * must hold the words on the button, or voice control cannot press it.
   */
  label: string;
  copiedLabel: string;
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
    <>
      <Button
        aria-label={copied ? copiedLabel : label}
        onClick={handleCopy}
        className={className}
      >
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        {copied ? t("copied") : t("copy")}
      </Button>
      {/* A button's children are not announced, so the news is said here. */}
      <span role="status" className="sr-only">
        {copied ? copiedLabel : ""}
      </span>
    </>
  );
}
