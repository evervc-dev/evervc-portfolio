import { EFFECTS } from "./effects";
import type { SeasonalEffect } from "./types";

/** Valor del ajuste que elige el efecto según la fecha. Vacío = ninguno; cualquier otro = id de un efecto. */
export const AUTO = "auto";

export function inSeason(e: Pick<SeasonalEffect, "from" | "to">, date: Date): boolean {
  const d = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return e.from <= e.to ? d >= e.from && d <= e.to : d >= e.from || d <= e.to;
}

export function resolveEffect(setting: string | null | undefined, date: Date, effects: readonly SeasonalEffect[] = EFFECTS): SeasonalEffect | null {
  if (!setting) return null;
  return effects.find((e) => (setting === AUTO ? inSeason(e, date) : e.id === setting)) ?? null;
}

/** Páginas para leer o escribir con calma: sin nada moviéndose detrás. */
export const isQuietPage = (pathname: string) => /^\/(blog\/[^/]+|recommend\/|privacy)/.test(pathname);
