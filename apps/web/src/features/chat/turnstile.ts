"use client";
import { env } from "@/lib/env";

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string; execute: (id: string) => void; reset: (id: string) => void };
  }
}

let widgetId: string | null = null;
let pending: ((t: string | null) => void) | null = null;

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

/** Token invisible de Cloudflare Turnstile. Sin site key (desarrollo) devuelve null y la API lo omite. */
export async function getTurnstileToken(): Promise<string | null> {
  if (!env.turnstileSiteKey) return null;
  try {
    await load();
    if (!widgetId) {
      const host = document.createElement("div");
      host.style.display = "none";
      document.body.appendChild(host);
      widgetId = window.turnstile!.render(host, {
        sitekey: env.turnstileSiteKey,
        size: "invisible",
        execution: "execute",
        callback: (t: string) => { pending?.(t); pending = null; },
        "error-callback": () => { pending?.(null); pending = null; },
      });
    }
    return await new Promise<string | null>((resolve) => {
      pending = resolve;
      window.turnstile!.reset(widgetId!);
      window.turnstile!.execute(widgetId!);
      setTimeout(() => { if (pending === resolve) { pending = null; resolve(null); } }, 8000);
    });
  } catch {
    return null;
  }
}
