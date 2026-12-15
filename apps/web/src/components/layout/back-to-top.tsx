"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

/** Botón flotante para volver arriba: aparece tras bajar una pantalla, encima del botón del asistente. */
export function BackToTop() {
  const t = useTranslations("nav");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button type="button" aria-label={t("top")} title={t("top")} tabIndex={visible ? 0 : -1} aria-hidden={!visible}
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        document.getElementById("main")?.focus({ preventScroll: true });
      }}
      className={cn(
        "fixed right-[26px] bottom-[88px] z-40 grid h-11 w-11 place-items-center rounded-full border border-line bg-chrome/90 text-muted shadow-lg backdrop-blur transition-all duration-300 hover:border-primary/50 hover:text-fg md:right-[38px] md:bottom-[104px]",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
      )}>
      <ArrowUp className="h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  );
}
