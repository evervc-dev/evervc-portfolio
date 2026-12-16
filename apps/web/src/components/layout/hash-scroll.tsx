"use client";
import { useEffect } from "react";

/**
 * Lleva a la sección del hash (/es#about) al llegar desde otra página. Next intenta el salto mientras aún se ve
 * el loading.tsx, no encuentra la sección y se queda arriba; esto lo repite cuando la página real ya está montada.
 */
export function HashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, []);
  return null;
}
