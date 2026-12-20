import type { SiteSettings } from "./types";

/** Secciones de la portada que se pueden ordenar u ocultar desde Ajustes del sitio (Contacto va siempre al final). */
export const SECTION_KEYS = ["about", "projects", "stack", "experience", "recommendations", "blog"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

/** Repositorio por defecto del enlace «Código fuente» si no se configura otro. */
export const DEFAULT_SOURCE_URL = "https://github.com/evervc-dev/evervc-portfolio";

/** Orden de los ajustes sin las ocultas; las que falten (p. ej. una sección nueva) van al final, visibles. */
export function sectionOrder(sections: SiteSettings["sections"] | undefined): SectionKey[] {
  const known = new Set<string>(SECTION_KEYS);
  const seen = new Set<string>();
  const out: SectionKey[] = [];
  for (const s of sections ?? []) {
    if (!known.has(s.key) || seen.has(s.key)) continue;
    seen.add(s.key);
    if (s.visible) out.push(s.key as SectionKey);
  }
  for (const k of SECTION_KEYS) if (!seen.has(k)) out.push(k);
  return out;
}

/** ¿Hay asistente? Solo se oculta si la API lo dice: con la API caída o de una versión anterior se asume que sí. */
export const hasAi = (site: { ai?: boolean } | null | undefined) => site?.ai !== false;
