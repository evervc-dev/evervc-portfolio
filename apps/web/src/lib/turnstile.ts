"use client";
import { env } from "@/lib/env";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      execute: (id: string) => void;
      reset: (id: string) => void;
    };
  }
}

let widgetId: string | null = null;
let host: HTMLDivElement | null = null;
let pending: ((t: string | null) => void) | null = null;

/** Tiempo máximo de espera: si Cloudflare pide un clic, la persona necesita unos segundos. */
const TIMEOUT_MS = 30_000;

function load(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("turnstile"));
    document.head.appendChild(s);
  });
}

function finish(token: string | null) {
  pending?.(token);
  pending = null;
}

/**
 * Token de Cloudflare Turnstile para los formularios públicos (chat, contacto, recomendaciones). Sin site key (desarrollo) devuelve null y la API no lo exige.
 *
 * El widget vive en un contenedor fijo y visible con `appearance: "interaction-only"`: no se ve nada salvo que
 * Cloudflare necesite que la persona marque la casilla (modo *Managed*). Un contenedor oculto con `display: none`
 * no puede mostrar esa casilla, y `size: "invisible"` no es un valor válido: lo invisible se elige en el panel.
 */
export async function getTurnstileToken(): Promise<string | null> {
  if (!env.turnstileSiteKey) return null;
  try {
    await load();
    if (!widgetId) {
      host = document.createElement("div");
      host.setAttribute("data-turnstile-host", "");
      host.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:80;";
      document.body.appendChild(host);
      widgetId = window.turnstile!.render(host, {
        sitekey: env.turnstileSiteKey,
        appearance: "interaction-only",
        execution: "execute",
        callback: (t: string) => finish(t),
        "error-callback": () => finish(null),
        "expired-callback": () => finish(null),
        "timeout-callback": () => finish(null),
      });
    }
    return await new Promise<string | null>((resolve) => {
      pending = resolve;
      window.turnstile!.reset(widgetId!);
      window.turnstile!.execute(widgetId!);
      setTimeout(() => { if (pending === resolve) finish(null); }, TIMEOUT_MS);
    });
  } catch {
    return null;
  }
}
