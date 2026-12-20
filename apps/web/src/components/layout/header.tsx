"use client";
import { Command, Menu as MenuIcon, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { BentoGrid } from "./bento-menu";
import { LocaleSwitch } from "./locale-switch";
import { ThemeToggle } from "./theme-toggle";
import { i18nEnabled } from "@/i18n/routing";
import { useUi } from "./ui-store";

/**
 * Header mínimo: logo, 3 enlaces, buscar (⌘K), idioma y tema. Las herramientas secundarias
 * (terminal, IA, RSS…) viven en ⌘K y en el bento del menú móvil.
 */
export function Header({ sourceUrl }: { sourceUrl: string }) {
  const t = useTranslations("nav");
  const { openCommand } = useUi();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- cerrar el menú móvil al navegar
  useEffect(() => setOpen(false), [pathname]);
  // Escape cierra el menú (y devuelve el foco al botón que lo abrió)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      document.querySelector<HTMLButtonElement>('button[aria-controls="mobile-nav"]')?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const links = [
    { href: "/#about", label: t("about") },
    { href: "/#projects", label: t("projects") },
    { href: "/blog", label: t("blog") },
    { href: "/#contact", label: t("contact") },
  ] as const;

  return (
    <header className={cn("sticky top-0 z-40 border-b border-line bg-chrome/90 backdrop-blur-xl transition-shadow", (scrolled || open) && "shadow-[0_8px_24px_-16px_rgb(0_0_0/0.6)]")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-fg">{t("skip")}</a>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-5 md:px-8">
        <Link href="/" aria-label={`evervc.dev — ${t("home")}`} className="rounded-md"><Logo /></Link>

        <nav aria-label={t("main")} className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-[var(--radius-sm)] px-3 py-2 text-[15px] text-muted transition-colors hover:text-fg">{l.label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button type="button" onClick={openCommand} className="hidden h-10 items-center gap-3 rounded-[var(--radius-md)] border border-line px-3 text-sm text-muted transition-colors hover:border-primary/50 hover:text-fg md:flex">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{t("search")}</span>
            <kbd className="inline-flex items-center gap-0.5 font-mono text-[11px]"><Command className="h-3 w-3" aria-hidden="true" />K</kbd>
          </button>
          <button type="button" onClick={openCommand} aria-label={t("search")} className={cn(buttonStyles({ variant: "ghost", size: "icon" }), "md:hidden")}>
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          {i18nEnabled && <LocaleSwitch label={t("language")} className="hidden md:inline-flex" />}
          <ThemeToggle label={t("theme")} />
          <button type="button" aria-label={open ? t("close") : t("menu")} aria-expanded={open} aria-controls="mobile-nav"
                  onClick={() => setOpen((o) => !o)} className={cn(buttonStyles({ variant: "ghost", size: "icon" }), "lg:hidden")}>
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <MenuIcon className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label={t("mobile")} className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-chrome px-5 pt-6 pb-10 lg:hidden">
          <ul className="space-y-1">
            {links.map((l, i) => (
              <li key={l.href} className="animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
                {/* Los enlaces a secciones (/#experience) no cambian el pathname: hay que cerrar el menú al tocarlos */}
                <Link href={l.href} onClick={() => setOpen(false)} className="flex items-center justify-between rounded-[var(--radius-md)] px-4 py-4 text-2xl font-semibold hover:bg-surface-2">
                  {l.label}<span className="font-mono text-xs text-muted">0{i + 1}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 space-y-4 border-t border-line pt-6">
            <BentoGrid sourceUrl={sourceUrl} onPick={() => setOpen(false)} />
            {i18nEnabled && <LocaleSwitch label={t("language")} className="w-full border border-line" />}
          </div>
        </nav>
      )}
    </header>
  );
}
