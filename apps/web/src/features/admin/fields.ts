import { i18nEnabled } from "@/i18n/routing";

/**
 * Descripción declarativa de los formularios del panel. Cada campo puede indicar:
 * - section: id de la sección en la que va (formularios largos, ver FormSection).
 * - half: comparte fila con el campo half siguiente en pantallas medianas (solo para pares: inicio/fin, equipo/estado).
 */
export type Base = {
  key: string; label: string; hint?: React.ReactNode; required?: boolean; placeholder?: string; section?: string; half?: boolean;
  /** Solo lectura para algunas filas: devuelve el motivo que se muestra (p. ej. «La escribió su autor»). */
  locked?: (row: Row) => string | false | undefined;
};

/** Sección de un formulario largo: en escritorio es un bloque con índice lateral; en móvil, un paso. */
export type FormSection = { id: string; title: string; description?: string };

export type Row = Record<string, unknown> & { id?: string };
export type Field =
  | Base & { type: "text" | "url" | "textarea"; maxLength?: number; format?: "email" }
  /** after: clave de otra fecha que esta no puede preceder (p. ej. fin ≥ inicio). */
  | Base & { type: "date"; after?: string }
  /** Entero entre min (por defecto 0) y max; vacío se guarda como min, o como null si es optional. */
  | Base & { type: "number"; min?: number; max?: number; optional?: boolean }
  | Base & { type: "localized"; multiline?: boolean; rows?: number; maxLength?: number }
  | Base & { type: "list" }
  | Base & { type: "toggle" }
  | Base & { type: "select"; options: (string | { value: string; label: string })[] }
  /** Sube a MinIO y guarda la URL. Con localized, guarda {es, en} (un archivo por idioma). */
  | Base & { type: "upload"; accept: "image" | "pdf"; folder: string; localized?: boolean }
  /** Mapa red → URL (LinkedIn, GitHub…). */
  | Base & { type: "socials" }
  /** Lista ordenada de enlaces con nombre: [{label, url}] (p. ej. repositorios). */
  | Base & { type: "links"; max: number; labelPlaceholder?: string; addLabel: string }
  /** Lista ordenada de imágenes con pie: [{url, caption}]; cada una se sube a MinIO o se pega su URL. */
  | Base & { type: "gallery"; max: number; folder: string }
  /** Lista ordenada de pares texto + texto: [{name, level}] (p. ej. idiomas). */
  | Base & { type: "pairs"; max: number; namePlaceholder: string; levelPlaceholder: string; nameMax: number; levelMax: number; addLabel: string }
  /** Orden y visibilidad de un conjunto fijo de elementos: [{key, visible}]. labels: nombre visible de cada clave. */
  | Base & { type: "order"; labels: Record<string, string> };

export type Link = { label: string; url: string };
export type Picture = { url: string; caption: string };
export type Pair = { name: string; level: string };
export type OrderItem = { key: string; visible: boolean };

/** Los archivos por idioma (el CV) sí se suben dos veces; los textos se escriben solo en español (ver Panel › Inglés). */
export const FILE_LOCALES = i18nEnabled ? (["es", "en"] as const) : (["es"] as const);
