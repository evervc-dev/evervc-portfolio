"use client";
import { ArrowRight, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonStyles } from "@/components/ui/button";
import { useUi } from "@/components/layout/ui-store";

/** Un CTA primario (proyectos) y una sola alternativa ghost. Nada más compite en el hero. */
export function HeroActions({ href = "/#projects" }: { href?: string }) {
  const t = useTranslations("hero");
  const { ai, openChat } = useUi();
  return (
    // Móvil: apilados a lo ancho (el ghost no tiene borde: al saltar de fila, su relleno lo desplazaba a la derecha).
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Link href={href} className={buttonStyles({ variant: "primary", size: "lg", className: "w-full sm:w-auto" })}>
        {t("cta")}<ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      {ai && <button type="button" onClick={() => openChat()} className={buttonStyles({ variant: "ghost", size: "lg", className: "w-full sm:w-auto" })}>
        <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />{t("ask")}
      </button>}
    </div>
  );
}
