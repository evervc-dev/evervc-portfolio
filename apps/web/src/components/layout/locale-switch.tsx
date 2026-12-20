"use client";
import { useLocale } from "next-intl";
import { useTransition } from "react";
import { cn } from "@/lib/cn";
import { useSwitchLocale } from "./use-switch-locale";

const LOCALES = [{ id: "es", name: "Español" }, { id: "en", name: "English" }] as const;

/**
 * ES | EN con el idioma actual resaltado. Antes mostraba solo el idioma de destino ("EN" estando en español) y se leía
 * como si fuera el actual.
 */
export function LocaleSwitch({ label, className }: { label: string; className?: string }) {
  const current = useLocale();
  const switchTo = useSwitchLocale();
  const [pending, start] = useTransition();
  return (
    <div role="group" aria-label={label} className={cn("inline-flex h-10 items-center gap-0.5 rounded-[var(--radius-sm)] border border-line p-0.5", className)}>
      {LOCALES.map(({ id, name }) => {
        const active = id === current;
        return (
          <button key={id} type="button" lang={id} aria-label={name} aria-pressed={active} disabled={pending}
            onClick={() => { if (!active) start(() => switchTo(id)); }}
            className={cn("h-full min-w-8 flex-1 rounded-[calc(var(--radius-sm)-3px)] px-2 font-mono text-[13px] transition-colors",
              active ? "cursor-default bg-surface-2 font-semibold text-fg" : "text-muted hover:text-fg")}>
            {id.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
