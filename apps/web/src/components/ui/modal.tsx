"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Toaster } from "sonner";
import { cn } from "@/lib/cn";

/**
 * Modal sobre <dialog> nativo: foco atrapado, Esc y backdrop gratis y accesibles.
 * Un solo scroll: encabezado y botones fijos, y solo el cuerpo se desplaza. El cuerpo es `relative` para que los
 * elementos posicionados de dentro (inputs `sr-only`, menús) no se escapen y estiren el diálogo.
 * showModal() pone el diálogo en la "top layer", por encima de cualquier z-index: los avisos (sonner) del layout
 * quedarían detrás del fondo difuminado. Por eso, mientras está abierto, el diálogo pinta su propio Toaster y el
 * global se oculta (globals.css).
 * Cierre: Esc y clic en el fondo llaman a onClose (no se cierra solo), para que un formulario pueda preguntar antes.
 * El clic en el fondo solo cuenta si empezó en el fondo: seleccionar texto dentro y soltar fuera no cierra.
 */
export function Modal({ open, onClose, title, children, footer, className }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const downOnBackdrop = useRef(false);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // autoFocus de React corre antes de showModal y se pierde: el botón marcado con data-autofocus recibe el foco
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onPointerDown={(e) => { downOnBackdrop.current = e.target === ref.current; }}
      onClick={(e) => { if (e.target === ref.current && downOnBackdrop.current) onClose(); downOnBackdrop.current = false; }}
      className={cn("m-auto max-h-[min(90dvh,900px)] w-[min(92vw,520px)] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex open:flex-col", className)}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-line px-6 py-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="grid h-9 w-9 place-items-center rounded-[var(--radius-sm)] text-muted hover:bg-surface-2 hover:text-fg">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">{children}</div>
      {footer && <div className="flex shrink-0 justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
      {open && <Toaster position="bottom-right" richColors />}
    </dialog>
  );
}
