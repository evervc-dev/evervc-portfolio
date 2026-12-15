"use client";
import { ImageOff } from "lucide-react";
import { useState } from "react";
import { Lightbox } from "@/components/ui/lightbox";

/**
 * Imagen dentro de un artículo: marco uniforme (centrada, alto máximo, sin recorte), pie de foto con el texto
 * alternativo y clic para verla completa. Si la URL no es una imagen, un aviso discreto en lugar del ícono roto.
 * Todo son <span>: el Markdown deja las imágenes dentro de un <p>.
 */
export function ArticleImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="not-prose my-8 flex items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-line px-4 py-6 text-sm text-muted">
        <ImageOff className="h-4 w-4 shrink-0" aria-hidden="true" />Imagen no disponible{alt ? `: ${alt}` : ""}
      </span>
    );
  }
  return (
    <span className="not-prose my-8 block">
      <Lightbox src={src} alt={alt} className="mx-auto w-fit max-w-full">
        {/* eslint-disable-next-line @next/next/no-img-element -- dimensiones desconocidas; el visor muestra el original */}
        <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)}
          className="mx-auto block max-h-[520px] w-auto max-w-full rounded-[var(--radius-md)] border border-line bg-surface object-contain transition-[filter] group-hover/lb:brightness-110" />
      </Lightbox>
      {alt && <span className="mt-2 block text-center text-sm text-muted">{alt}</span>}
    </span>
  );
}
