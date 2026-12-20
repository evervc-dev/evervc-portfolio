"use client";
import { env } from "@/lib/env";

export class ApiError extends Error {
  /** Errores por campo (RFC 9457 + propiedad `errors` de la API), con la clave del campo del formulario. */
  public readonly fieldErrors: Record<string, string>;
  constructor(public status: number, message: string, public body?: unknown) {
    super(message);
    this.fieldErrors = fieldErrorsOf(body);
  }
}

/** "tags[0].<list element>" → "tags": el formulario marca el campo completo. */
function fieldErrorsOf(body: unknown): Record<string, string> {
  const raw = (body as { errors?: Record<string, string> } | null)?.errors;
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const key = k.split(/[.[]/)[0]!;
    out[key] ??= String(v);
  }
  return out;
}

/**
 * Mensaje legible para el aviso. La API responde ProblemDetail con `detail` en español; si la respuesta no viene de
 * ella (proxy, Cloudflare, error no controlado), se evita mostrar "Internal Server Error" o "Bad Request" a secas.
 */
export function messageFor(status: number, detail?: string | null): string {
  if (detail && !/^(Internal Server Error|Bad Request|Error \d+)$/i.test(detail)) return detail;
  const known: Record<number, string> = {
    400: "Los datos enviados no tienen el formato esperado",
    403: "No tienes permiso para esta acción",
    404: "No se encontró el registro (quizá se eliminó)",
    409: "Hay un conflicto con datos existentes",
    413: "El archivo es demasiado grande",
    422: "Revisa los campos marcados",
    429: "Demasiados intentos: espera un momento y vuelve a probar",
    502: "La API no responde (¿se está desplegando?). Prueba en unos segundos",
    503: "La API no está disponible en este momento. Prueba en unos segundos",
  };
  return known[status] ?? (status >= 500 ? `Error interno de la API (${status}). Revisa los logs del contenedor api` : `Error ${status}`);
}

/**
 * Cliente del panel: cookie HttpOnly (credentials: include) + cabecera anti-CSRF obligatoria en mutaciones.
 * Un 401 lleva al login.
 */
export async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(`${env.publicApiUrl}/api/v1${path}`, {
    ...init,
    credentials: "include",
    headers: { "X-Evervc-Admin": "1", ...(isForm ? {} : { "Content-Type": "application/json" }), ...init.headers },
  });
  if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- fuera de React: recarga completa a propósito para limpiar la caché del panel
    window.location.assign(`${window.location.origin}/admin/login`);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { detail?: string } | null;
    throw new ApiError(res.status, messageFor(res.status, body?.detail), body);
  }
  // 204 y también los 202 («aceptado, en marcha») llegan sin cuerpo: res.json() fallaría con una orden que sí se aceptó
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const json = (data: unknown) => JSON.stringify(data);

export type PostStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export interface AdminPost {
  id: string; slug: string; locale: "es" | "en"; translationKey: string; title: string; excerpt: string; seoDescription: string | null;
  contentMd: string; coverImageUrl: string | null; status: PostStatus; readingTimeMin: number; publishedAt: string | null; updatedAt: string; tags: string[];
}
export interface Dashboard {
  publishedPosts: number; views: number; failedLogins: number;
  topPosts: { slug: string; locale: string; title: string; views: number }[];
  topQuestions: { question: string; times: number; answered: boolean }[];
  unanswered: { question: string; times: number }[];
  chatsPerDay: { day: string; count: number }[];
  recentLogins: { email: string; success: boolean; stage: string; reason: string; at: string }[];
}
