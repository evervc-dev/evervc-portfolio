"use client";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SmartImage } from "@/components/ui/smart-image";
import { cn } from "@/lib/cn";

export interface GalleryImage { url: string; caption: string }

/** Cuántas miniaturas caben en la rejilla de escritorio (la quinta lleva «+N» si hay más). */
export const MAX_TILES = 5;

/** Tamaño de cada miniatura en la rejilla de 4×2 según cuántas se muestran: la primera siempre es la grande. */
export function tileSpans(n: number): string[] {
  const big = "md:col-span-2 md:row-span-2";
  if (n <= 1) return [big];
  if (n === 2) return [big, big];
  if (n === 3) return [big, "md:col-span-2", "md:col-span-2"];
  if (n === 4) return [big, "md:col-span-2", "", ""];
  return [big, "", "", "", ""];
}

/**
 * Portada + galería del proyecto. Con una imagen: enmarcada como ventana del navegador. Con varias: rejilla
 * (una grande y hasta cuatro pequeñas; en móvil solo la grande con el contador). Cualquier imagen abre el visor,
 * donde se pasa de una a otra con las flechas, el teclado (← →) o deslizando.
 */
export function ProjectGallery({ images, title, host }: { images: GalleryImage[]; title: string; host: string | null }) {
  const t = useTranslations("projects.gallery");
  const [open, setOpen] = useState<number | null>(null);
  if (!images.length) return null;
  const alt = (i: number) => images[i]?.caption || (i === 0 ? title : t("imageOf", { n: i + 1, total: images.length }));

  if (images.length === 1) {
    return (
      <>
        <button type="button" onClick={() => setOpen(0)} aria-label={`${t("open")}: ${alt(0)}`}
          className="group/lb block w-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <span className="block overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface shadow-2xl shadow-black/20">
            <span className="flex h-9 items-center gap-1.5 border-b border-line bg-surface-2 px-4" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" />
              {host && <span className="ml-3 truncate font-mono text-xs text-muted">{host}</span>}
            </span>
            <span className="relative block aspect-[16/9] bg-surface-2">
              <SmartImage src={images[0]!.url} alt="" fill priority sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover object-top transition-transform duration-500 group-hover/lb:scale-[1.01]" />
            </span>
          </span>
        </button>
        {open !== null && <Viewer images={images} index={open} alt={alt} onIndex={setOpen} onClose={() => setOpen(null)} />}
      </>
    );
  }

  const shown = images.slice(0, MAX_TILES);
  const spans = tileSpans(shown.length);
  const extra = images.length - shown.length;
  return (
    <>
      <div className="grid gap-3 md:h-[440px] md:grid-cols-4 md:grid-rows-2 lg:h-[520px]">
        {shown.map((img, i) => (
          <button key={img.url + i} type="button" onClick={() => setOpen(i)} aria-label={`${t("open")}: ${alt(i)}`}
            className={cn("group/tile relative cursor-zoom-in overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              spans[i], i === 0 ? "aspect-[16/10] md:aspect-auto" : "hidden md:block")}>
            <SmartImage src={img.url} alt="" fill priority={i === 0} sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "25vw"}
              className="object-cover object-top transition-transform duration-500 motion-safe:group-hover/tile:scale-[1.03]" />
            {i === shown.length - 1 && extra > 0 && (
              <span className="absolute inset-0 grid place-items-center bg-black/60 text-2xl font-semibold text-white" aria-hidden="true">+{extra}</span>
            )}
            {i === 0 && (
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs font-medium text-white md:hidden" aria-hidden="true">
                <Images className="h-3.5 w-3.5" />{t("count", { count: images.length })}
              </span>
            )}
          </button>
        ))}
      </div>
      {open !== null && <Viewer images={images} index={open} alt={alt} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}

function Viewer({ images, index, alt, onIndex, onClose }: {
  images: GalleryImage[]; index: number; alt: (i: number) => string; onIndex: (i: number) => void; onClose: () => void;
}) {
  const t = useTranslations("projects.gallery");
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const many = images.length > 1;
  const go = useCallback((d: number) => onIndex((index + d + images.length) % images.length), [index, images.length, onIndex]);

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { document.body.style.overflow = prevOverflow; prevFocus?.focus(); };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (many && e.key === "ArrowRight") go(1);
      else if (many && e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, many, onClose]);

  const img = images[index]!;
  const nav = "absolute top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white";
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={alt(index)} onClick={onClose}
      onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; }}
      onTouchEnd={(e) => {
        const start = touchX.current, end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (many && start != null && end != null && Math.abs(end - start) > 50) go(end < start ? 1 : -1);
      }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black/90 p-4 backdrop-blur-sm motion-safe:animate-[fade-in_150ms_ease-out] md:px-20 md:py-10">
      {many && <p className="absolute top-6 left-6 font-mono text-sm text-white/80" aria-live="polite">{index + 1} / {images.length}</p>}
      <button ref={closeRef} type="button" onClick={onClose} aria-label={t("close")}
        className="absolute top-4 right-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
      {many && (
        <>
          <button type="button" aria-label={t("prev")} onClick={(e) => { e.stopPropagation(); go(-1); }} className={cn(nav, "left-3 md:left-6")}><ChevronLeft className="h-6 w-6" aria-hidden="true" /></button>
          <button type="button" aria-label={t("next")} onClick={(e) => { e.stopPropagation(); go(1); }} className={cn(nav, "right-3 md:right-6")}><ChevronRight className="h-6 w-6" aria-hidden="true" /></button>
        </>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- tamaño natural, sin recorte ni optimización */}
      <img key={img.url} src={img.url} alt={alt(index)} onClick={(e) => e.stopPropagation()}
        className="max-h-[80vh] max-w-full rounded-[var(--radius-md)] object-contain shadow-2xl motion-safe:animate-[fade-in_150ms_ease-out]" />
      {img.caption && <p className="max-w-2xl text-center text-sm text-white/80">{img.caption}</p>}
    </div>,
    document.body,
  );
}
