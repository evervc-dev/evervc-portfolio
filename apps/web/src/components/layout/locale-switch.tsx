"use client";
import { useLocale } from "next-intl";
import { useTransition } from "react";
import { useParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** Cambio de idioma discreto: muestra solo el idioma al que vas ("EN" estando en español). */
export function LocaleSwitch({ label, className }: { label: string; className?: string }) {
  const locale = useLocale() as "es" | "en";
  const next = locale === "es" ? "en" : "es";
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [pending, start] = useTransition();
  return (
    <button type="button" lang={next} aria-label={`${label}: ${next === "en" ? "English" : "Español"}`} disabled={pending}
      onClick={() => start(() => {
        // @ts-expect-error -- pathname tipado laxo; next-intl acepta params dinámicos
        router.replace({ pathname, params }, { locale: next });
      })}
      className={cn("inline-flex h-10 min-w-10 items-center justify-center rounded-[var(--radius-sm)] px-2 font-mono text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg", className)}>
      {next.toUpperCase()}
    </button>
  );
}
