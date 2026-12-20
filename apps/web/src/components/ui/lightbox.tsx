"use client";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

/**
 * Envuelve una imagen: al hacer clic la abre a pantalla completa, sin recortes (object-contain).
 * Se cierra con Esc, con el botón o tocando fuera. El visor va en un portal: así puede vivir dentro de un <p> del Markdown.
 */
export function Lightbox({ src, alt, children, className }: {
  src: string; alt: string; children: ReactNode; className?: string;
}) {
  const t = useTranslations("lightbox");
  const label = t("open");
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    const opener = trigger.current;
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); opener?.focus(); };
  }, [open]);

  return (
    <>
      <button ref={trigger} type="button" onClick={() => setOpen(true)} aria-label={alt ? `${label}: ${alt}` : label}
        className={cn("group/lb relative block cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary", className)}>
        {children}
      </button>
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label={alt || label} onClick={() => setOpen(false)}
          className="fixed inset-0 z-[100] flex cursor-zoom-out flex-col items-center justify-center gap-3 bg-black/90 p-4 backdrop-blur-sm motion-safe:animate-[fade-in_150ms_ease-out] md:p-10">
          <button ref={close} type="button" onClick={() => setOpen(false)} aria-label={t("close")}
            className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- tamaño natural, sin recorte ni optimización */}
          <img src={src} alt={alt} className="max-h-[85vh] max-w-full rounded-[var(--radius-md)] object-contain shadow-2xl" />
          {alt && <p className="max-w-2xl text-center text-sm text-white/80">{alt}</p>}
        </div>,
        document.body,
      )}
    </>
  );
}
