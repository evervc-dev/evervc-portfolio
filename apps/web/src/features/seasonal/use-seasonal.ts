"use client";
import { useSyncExternalStore } from "react";
import { usePathname } from "@/i18n/navigation";
import { isQuietPage, resolveEffect } from "./resolve";

const KEY = "evervc.seasonal.paused";
const CHANGED = "seasonal:paused";
const REDUCE = "(prefers-reduced-motion: reduce)";

const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  window.addEventListener(CHANGED, cb);
  window.addEventListener("storage", cb);
  return () => { mq.removeEventListener("change", cb); window.removeEventListener(CHANGED, cb); window.removeEventListener("storage", cb); };
};

/** Sin acceso al almacenamiento (modo estricto del navegador) la pausa dura lo que la página. */
let memory = false;
const isPaused = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return memory; } };

export function setPaused(paused: boolean) {
  memory = paused;
  try { if (paused) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* queda en memoria */ }
  window.dispatchEvent(new Event(CHANGED));
}

/**
 * Efecto activo para este visitante. La fecha es la suya y se mira en el navegador: la página está en caché y, si se
 * decidiera en el servidor, la nieve seguiría cayendo pasada la temporada.
 */
export function useSeasonal(setting: string | null | undefined) {
  const pathname = usePathname();
  const state = useSyncExternalStore(subscribe, () => (window.matchMedia(REDUCE).matches ? "reduced" : isPaused() ? "paused" : "on"), () => "server");
  const effect = state === "server" || state === "reduced" || isQuietPage(pathname) ? null : resolveEffect(setting, new Date());
  return { effect, paused: state === "paused" };
}
