"use client";
import { ArrowRight, Download, Sparkles, SquareTerminal } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonStyles } from "@/components/ui/button";
import { SplitButton } from "@/components/ui/split-button";
import { useUi } from "@/components/layout/ui-store";

/** Un único CTA primario (proyectos); el resto son ghost/secondary para no competir. */
export function HeroActions({ cvUrl }: { cvUrl: string }) {
  const t = useTranslations("hero");
  const { openChat, openTerminal } = useUi();
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/#projects" className={buttonStyles({ variant: "primary", size: "lg" })}>
          {t("cta")}<ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        {cvUrl && (
          <SplitButton label={t("cv")} href={cvUrl} menuLabel={t("cv")} icon={<Download className="h-4 w-4" aria-hidden="true" />}
            items={[
              { label: t("cvEs"), href: cvUrl.replace(/-en(\.pdf)$/, "-es$1"), onSelect: () => {} },
              { label: t("cvEn"), href: cvUrl.replace(/-es(\.pdf)$/, "-en$1"), onSelect: () => {} },
            ]} />
        )}
        <button type="button" onClick={() => openChat()} className={buttonStyles({ variant: "ghost", size: "lg" })}>
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />{t("ask")}
        </button>
      </div>
      <button type="button" onClick={openTerminal} className="inline-flex w-fit items-center gap-2 font-mono text-xs text-muted hover:text-fg">
        <SquareTerminal className="h-3.5 w-3.5" aria-hidden="true" />{t("terminalHint")} <kbd className="rounded border border-line px-1.5">~</kbd>
      </button>
    </div>
  );
}
