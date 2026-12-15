"use client";
import { ArrowRight, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonStyles } from "@/components/ui/button";
import { useUi } from "@/components/layout/ui-store";

/** Un CTA primario (proyectos) y una sola alternativa ghost. Nada más compite en el hero. */
export function HeroActions({ href = "/#projects" }: { href?: string }) {
  const t = useTranslations("hero");
  const { openChat } = useUi();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href={href} className={buttonStyles({ variant: "primary", size: "lg" })}>
        {t("cta")}<ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <button type="button" onClick={() => openChat()} className={buttonStyles({ variant: "ghost", size: "lg" })}>
        <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />{t("ask")}
      </button>
    </div>
  );
}
