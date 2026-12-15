"use client";
import { Copy, Download, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { SplitButton } from "@/components/ui/split-button";
import { toast } from "sonner";
import { buttonStyles } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { useUi } from "@/components/layout/ui-store";
import { i18nEnabled } from "@/i18n/routing";

export function AskAiButton({ label }: { label: string }) {
  const { openChat } = useUi();
  return (
    <button type="button" onClick={() => openChat()} className={buttonStyles({ variant: "ghost", size: "lg" })}>
      <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />{label}
    </button>
  );
}

export function CopyEmailButton({ email, label, done }: { email: string; label: string; done: string }) {
  return (
    <Tooltip content={label}>
      <button type="button" aria-label={label} className={buttonStyles({ variant: "ghost", size: "icon", className: "h-11 w-11" })}
        onClick={async () => { await navigator.clipboard.writeText(email); toast.success(done); }}>
        <Copy className="h-4 w-4" aria-hidden="true" />
      </button>
    </Tooltip>
  );
}

/** CV: descarga directa. Con la traducción activa, split button para elegir idioma. */
export function CvButton({ cvUrl, variant = "secondary" }: { cvUrl: string; variant?: "primary" | "secondary" }) {
  const t = useTranslations("hero");
  if (!i18nEnabled) {
    return (
      <a href={cvUrl} target="_blank" rel="noreferrer" download className={buttonStyles({ variant, size: "lg" })}>
        <Download className="h-4 w-4" aria-hidden="true" />{t("cv")}
      </a>
    );
  }
  return (
    <SplitButton label={t("cv")} href={cvUrl} menuLabel={t("cv")} icon={<Download className="h-4 w-4" aria-hidden="true" />}
      items={[
        { label: t("cvEs"), href: cvUrl.replace(/-en(\.pdf)$/, "-es$1"), onSelect: () => {} },
        { label: t("cvEn"), href: cvUrl.replace(/-es(\.pdf)$/, "-en$1"), onSelect: () => {} },
      ]} />
  );
}
