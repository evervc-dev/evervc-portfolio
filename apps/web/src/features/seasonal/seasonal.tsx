"use client";
import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { setPaused, useSeasonal } from "./use-seasonal";

// El motor solo se descarga si hay un efecto activo
const SeasonalCanvas = dynamic(() => import("./seasonal-canvas"), { ssr: false });

export function Seasonal({ setting }: { setting: string | null | undefined }) {
  const { effect, paused } = useSeasonal(setting);
  return effect && !paused ? <SeasonalCanvas key={effect.id} effect={effect} /> : null;
}

/** Todo movimiento que dura más de 5 s debe poder pararse (WCAG 2.2.2). Va en el pie: está, pero no distrae. */
export function SeasonalToggle({ setting }: { setting: string | null | undefined }) {
  const t = useTranslations("seasonal");
  const { effect, paused } = useSeasonal(setting);
  if (!effect) return null;
  const Icon = paused ? Play : Pause;
  return (
    <button type="button" onClick={() => setPaused(!paused)} className="inline-flex items-center gap-1.5 hover:text-fg">
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />{paused ? t("resume") : t("pause")}
    </button>
  );
}
