"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

/** Destino interno al que llevaría el clic, o null si no abandona la página (otra pestaña, descarga, otro sitio, ancla…). */
export function leavingTo(e: MouseEvent, here: Location): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.origin !== here.origin) return null;
  if (a.pathname === here.pathname && a.search === here.search) return null;
  return a.pathname + a.search + a.hash;
}

/**
 * Con cambios sin guardar, pregunta antes de salir por un enlace (menú, «Volver»), con «Atrás» o cerrando la pestaña.
 * Next no permite cancelar una navegación: los enlaces se interceptan antes de que los vea, y para «Atrás» se añade una
 * entrada igual en el historial, que es la que se consume. `release` la quita: llámalo tras guardar, antes de navegar.
 */
export function useLeaveGuard(dirty: boolean, confirmLeave: () => Promise<boolean>) {
  const router = useRouter();
  const armed = useRef(false);
  const ignorePop = useRef(false);
  /** Ya se confirmó la salida: si Next recarga la página entera (otra versión en el servidor), no hay que frenarla. */
  const leaving = useRef(false);
  const confirm = useRef(confirmLeave);
  useEffect(() => { confirm.current = confirmLeave; });

  const release = useCallback(() => new Promise<void>((resolve) => {
    if (!armed.current) return resolve();
    armed.current = false;
    ignorePop.current = true;
    window.addEventListener("popstate", () => { ignorePop.current = false; resolve(); }, { once: true });
    window.history.back();
  }), []);

  useEffect(() => {
    if (!dirty) return;
    const arm = () => { window.history.pushState(null, "", window.location.href); armed.current = true; };
    if (!armed.current) arm();
    let asking = false;
    const ask = async (leave: () => void) => {
      if (asking) return;
      asking = true;
      const ok = await confirm.current();
      asking = false;
      if (ok) { leaving.current = true; leave(); }
    };
    const onUnload = (e: BeforeUnloadEvent) => { if (!leaving.current) e.preventDefault(); };
    const onClick = (e: MouseEvent) => {
      const href = leavingTo(e, window.location);
      if (!href) return;
      e.preventDefault();
      e.stopPropagation();
      void ask(() => void release().then(() => router.push(href)));
    };
    const onPop = () => {
      if (ignorePop.current) return;
      arm();
      void ask(() => { armed.current = false; ignorePop.current = true; window.history.go(-2); });
    };
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, release, router]);

  return release;
}
