"use client";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Button } from "./button";
import { Modal } from "./modal";

export interface ConfirmOptions {
  title: string;
  body?: ReactNode;
  /** Botón que hace la acción (salir, eliminar…). */
  confirmLabel: string;
  /** Botón para no hacerla: es el seguro y el que recibe el foco. */
  cancelLabel?: string;
  danger?: boolean;
}

/**
 * Confirmación con el estilo del sitio (en lugar de window.confirm). Uso:
 *   const [ask, dialog] = useConfirm();  …  if (await ask({ title, confirmLabel })) …;  return <>{…}{dialog}</>;
 * El foco empieza en la opción segura; Esc o clic en el fondo equivalen a cancelar.
 */
export function useConfirm(): [(o: ConfirmOptions) => Promise<boolean>, ReactNode] {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const ask = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    setOpts(o);
  }), []);
  const done = (v: boolean) => { resolver.current?.(v); resolver.current = null; setOpts(null); };
  const dialog = (
    <Modal open={!!opts} onClose={() => done(false)} title={opts?.title ?? ""} className="w-[min(92vw,440px)]"
      footer={opts && <>
        <Button variant="ghost" onClick={() => done(true)} className={opts.danger ? "text-danger hover:bg-danger/10" : undefined}>{opts.confirmLabel}</Button>
        <Button variant="primary" data-autofocus onClick={() => done(false)}>{opts.cancelLabel ?? "Cancelar"}</Button>
      </>}>
      {opts?.body && <div className="text-sm leading-relaxed text-muted">{opts.body}</div>}
    </Modal>
  );
  return [ask, dialog];
}

/** Textos comunes: salir de un formulario con cambios. */
export const LEAVE_UNSAVED: ConfirmOptions = {
  title: "¿Salir sin guardar?",
  body: "Los cambios que hiciste en este formulario se perderán.",
  confirmLabel: "Salir sin guardar",
  cancelLabel: "Seguir editando",
  danger: true,
};
