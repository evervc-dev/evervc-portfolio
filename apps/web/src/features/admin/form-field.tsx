"use client";
import { useId, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError } from "./admin-api";

export type FieldErrors = Record<string, string>;

/** Atributos que el control (input, textarea, select) recibe para quedar ligado a su etiqueta, ayuda y error. */
export interface ControlProps { id: string; "aria-describedby"?: string; "aria-invalid"?: true; "aria-required"?: true }

/**
 * Campo de formulario del panel: etiqueta (con * si es obligatorio), control, y debajo la indicación y el error.
 * La indicación va bajo el control para que dos campos en la misma fila queden alineados aunque solo uno tenga ayuda.
 * El control se pinta con una función que recibe id y aria-* para que lectores de pantalla lean ayuda y error.
 */
export function FormField({ label, required, hint, error, aside, children }: {
  label: string; required?: boolean; hint?: ReactNode; error?: string; aside?: ReactNode; children: (p: ControlProps) => ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1.5" data-field-error={error ? "true" : undefined}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
          {required && <><span aria-hidden="true" className="ml-0.5 text-danger">*</span><span className="sr-only"> (obligatorio)</span></>}
        </label>
        {aside && <span className="font-mono text-xs text-muted">{aside}</span>}
      </div>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined, "aria-required": required ? true : undefined })}
      {hint && <p id={hintId} className="text-xs leading-relaxed text-muted">{hint}</p>}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-xs font-medium text-danger">
          <CircleAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />{error}
        </p>
      )}
    </div>
  );
}

/** Leyenda al inicio del formulario. */
export function RequiredNote() {
  return <p className="text-xs text-muted">Los campos con <span className="text-danger">*</span> son obligatorios.</p>;
}

/** Errores por campo de una respuesta de la API (vacío si el error no es de validación). */
export function apiFieldErrors(e: unknown): FieldErrors {
  return e instanceof ApiError ? e.fieldErrors : {};
}

/** Lleva la vista y el foco al primer campo con error (tras pintarlo). */
export function focusFirstError(root: HTMLElement | null) {
  requestAnimationFrame(() => {
    const el = root?.querySelector<HTMLElement>('[data-field-error] [aria-invalid="true"], [data-field-error] input, [data-field-error] textarea, [data-field-error] select');
    el?.scrollIntoView({ block: "center" });
    el?.focus({ preventScroll: true });
  });
}

/** URL absoluta http(s), la misma regla que la API. */
export const isHttpUrl = (s: string) => /^https?:\/\/\S+$/.test(s.trim());
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
