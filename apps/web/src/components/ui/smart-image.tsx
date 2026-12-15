"use client";
import Image, { type ImageProps } from "next/image";
import { useState, type ReactNode } from "react";
import { isOptimizable } from "@/lib/media";

/**
 * next/image que acepta cualquier URL: optimiza las de nuestro almacenamiento y muestra las externas sin optimizar.
 * Si la URL no carga o no es una imagen (p. ej. el enlace a una página), pinta `fallback` en lugar de un ícono roto.
 */
export function SmartImage({ src, alt, fallback = null, ...props }: Omit<ImageProps, "src"> & { src: string; fallback?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return <Image {...props} src={src} alt={alt} unoptimized={!isOptimizable(src)} onError={() => setFailed(true)} />;
}
