"use client";
import { useLocale } from "next-intl";
import { useTransition } from "react";
import { cn } from "@/lib/cn";
import { useSwitchLocale } from "./use-switch-locale";

/** Cambio de idioma discreto: muestra solo el idioma al que vas ("EN" estando en español). */
export function LocaleSwitch({ label, className }: { label: string; className?: string }) {
  const next = useLocale() === "es" ? "en" : "es";
  const switchTo = useSwitchLocale();
  const [pending, start] = useTransition();
  return (
    <button type="button" lang={next} aria-label={`${label}: ${next === "en" ? "English" : "Español"}`} disabled={pending}
      onClick={() => start(() => switchTo(next))}
      className={cn("inline-flex h-10 min-w-10 items-center justify-center rounded-[var(--radius-sm)] px-2 font-mono text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg", className)}>
      {next.toUpperCase()}
    </button>
  );
}
