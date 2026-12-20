"use client";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Campo de los formularios públicos: etiqueta, control, ayuda y error enlazados para lectores de pantalla. */
export function PublicField({ id, label, hint, error, optional, aside, children, className }: {
  id: string; label: string; hint?: string; error?: string; optional?: string; children: ReactNode; className?: string;
  /** Dato breve a la derecha de la ayuda (p. ej. un contador de caracteres). */
  aside?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}{optional && <span className="ml-1.5 font-normal text-muted">{optional}</span>}
      </label>
      {children}
      {(hint || error || aside) && (
        <div className="flex items-start justify-between gap-4">
          {error ? <p id={`${id}-error`} role="alert" className="text-xs text-danger">{error}</p>
            : hint ? <p id={`${id}-hint`} className="text-xs text-muted">{hint}</p> : <span />}
          {aside && <span className="shrink-0 font-mono text-xs text-muted" aria-hidden="true">{aside}</span>}
        </div>
      )}
    </div>
  );
}

/** Props de accesibilidad para el control de un PublicField. */
export const describedBy = (id: string, error?: string, hint?: string) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
});

/** Trampa para bots: un campo que una persona no ve ni alcanza con el teclado. Si llega relleno, la API lo descarta. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>Website<input tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} /></label>
    </div>
  );
}

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

/** Envía JSON a la API pública con el token de Turnstile. Devuelve los errores por campo (422) o lanza con el estado. */
export async function postPublic(url: string, body: unknown, token: string | null): Promise<{ ok: true } | { ok: false; status: number; errors: Record<string, string> }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { "X-Turnstile-Token": token } : {}) },
    body: JSON.stringify(body),
  });
  if (res.ok) return { ok: true };
  const data = (await res.json().catch(() => ({}))) as { errors?: Record<string, string>; detail?: string };
  return { ok: false, status: res.status, errors: data.errors ?? (data.detail ? { _: data.detail } : {}) };
}

/** La API responde sus mensajes en español. En inglés se usan los de la web: el del campo si existe, o uno general. */
export function localizeErrors(errors: Record<string, string>, locale: string, message: (key: string) => string | null): Record<string, string> {
  if (locale === "es") return errors;
  return Object.fromEntries(Object.keys(errors).map((k) => [k, (k === "_" ? message("generic") : message(k)) ?? message("invalid") ?? ""]));
}
