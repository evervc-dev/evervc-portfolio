"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** external: el enlace se abre en otra pestaña. */
export interface MenuItem { label: string; icon?: ReactNode; onSelect: () => void; danger?: boolean; href?: string; external?: boolean }

/**
 * Menú desplegable genérico: lo usan el split button, el kebab (⋮) y el meatballs (⋯).
 * Se abre hacia abajo; si no cabe en la ventana (p. ej. en la última fila de una lista)
 * y arriba hay más espacio, se abre hacia arriba.
 */
export function Menu({ trigger, items, align = "end", label }: {
  trigger: (props: { onClick: () => void; "aria-expanded": boolean; "aria-haspopup": "menu"; "aria-controls": string }) => ReactNode;
  items: MenuItem[]; align?: "start" | "end"; label: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);
  // Antes de pintar: mide el espacio libre y decide hacia dónde abrir (sin parpadeo)
  useLayoutEffect(() => {
    if (!open || !root.current || !panel.current) return;
    const trigger = root.current.getBoundingClientRect();
    const needed = panel.current.offsetHeight + 6 + 8;
    const below = window.innerHeight - trigger.bottom;
    setUp(below < needed && trigger.top > below);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    root.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  return (
    <div ref={root} className="relative inline-flex">
      {trigger({ onClick: () => setOpen((o) => !o), "aria-expanded": open, "aria-haspopup": "menu", "aria-controls": id })}
      {open && (
        <div ref={panel} id={id} role="menu" aria-label={label} data-placement={up ? "top" : "bottom"}
             className={cn("absolute z-50", up ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]", "min-w-48 rounded-[var(--radius-md)] border border-line bg-surface p-1 shadow-xl animate-fade-up", align === "end" ? "right-0" : "left-0")}>
          {items.map((it, i) => {
            const cls = cn("flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm hover:bg-surface-2 focus:bg-surface-2 focus:outline-none", it.danger && "text-danger");
            return it.href ? (
              <a key={i} role="menuitem" href={it.href} className={cls} onClick={() => setOpen(false)} {...(it.external && { target: "_blank", rel: "noreferrer" })}>{it.icon}{it.label}</a>
            ) : (
              <button key={i} role="menuitem" type="button" className={cls} onClick={() => { setOpen(false); it.onSelect(); }}>{it.icon}{it.label}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}
