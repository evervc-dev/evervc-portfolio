"use client";
import { Copy, Download, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { buttonStyles } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { useUi } from "@/components/layout/ui-store";

export function AskAiButton({ label }: { label: string }) {
  const { ai, openChat } = useUi();
  if (!ai) return null;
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

/** CV: descarga directa. La API entrega el del idioma de la página (o el español si no hay otro). */
export function CvButton({ cvUrl, variant = "secondary" }: { cvUrl: string; variant?: "primary" | "secondary" }) {
  const t = useTranslations("hero");
  return (
    <a href={cvUrl} target="_blank" rel="noreferrer" download className={buttonStyles({ variant, size: "lg" })}>
      <Download className="h-4 w-4" aria-hidden="true" />{t("cv")}
    </a>
  );
}
