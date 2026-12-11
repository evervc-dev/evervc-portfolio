"use client";
import { Command, Menu as MenuIcon, Search, SquareTerminal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";
import { BentoMenu } from "./bento-menu";
import { LocaleSwitch } from "./locale-switch";
import { ThemeToggle } from "./theme-toggle";
import { useUi } from "./ui-store";

export function Header() {
  const t = useTranslations("nav");
  const { openCommand, openTerminal } = useUi();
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
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const links = [
    { href: "/#projects", label: t("projects") },
    { href: "/#stack", label: t("stack") },
    { href: "/#experience", label: t("experience") },
    { href: "/blog", label: t("blog") },
  ] as const;

  return (
    <header className={cn("sticky top-0 z-40 border-b transition-colors", scrolled || open ? "border-line bg-bg/85 backdrop-blur-xl" : "border-transparent")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-fg">{t("skip")}</a>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 md:px-8">
        <Link href="/" aria-label="evervc.dev — inicio" className="rounded-md"><Logo /></Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-[var(--radius-sm)] px-3 py-2 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg">{l.label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button type="button" onClick={openCommand} className="hidden h-10 items-center gap-2 rounded-[var(--radius-md)] border border-line bg-surface px-3 text-sm text-muted hover:text-fg md:flex">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{t("search")}</span>
            <kbd className="ml-3 inline-flex items-center gap-0.5 rounded border border-line px-1.5 font-mono text-[11px]"><Command className="h-3 w-3" aria-hidden="true" />K</kbd>
          </button>
          <button type="button" onClick={openCommand} aria-label={t("search")} className={cn(buttonStyles({ variant: "ghost", size: "icon" }), "md:hidden")}>
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <Tooltip content={t("terminal")} side="bottom" className="hidden md:inline-flex">
            <button type="button" onClick={openTerminal} aria-label={t("terminal")} className={buttonStyles({ variant: "ghost", size: "icon" })}>
              <SquareTerminal className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </Tooltip>
          <div className="hidden md:block"><LocaleSwitch label={t("language")} /></div>
          <ThemeToggle label={t("theme")} />
          <BentoMenu />
          {/* Hamburguesa: solo en móvil/tablet */}
          <button type="button" aria-label={open ? t("close") : t("menu")} aria-expanded={open} aria-controls="mobile-nav"
                  onClick={() => setOpen((o) => !o)} className={cn(buttonStyles({ variant: "ghost", size: "icon" }), "lg:hidden")}>
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <MenuIcon className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Móvil" className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-bg px-5 pt-6 pb-10 lg:hidden">
          <ul className="space-y-1">
            {links.map((l, i) => (
              <li key={l.href} className="animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
                <Link href={l.href} className="flex items-center justify-between rounded-[var(--radius-md)] px-4 py-4 text-2xl font-semibold hover:bg-surface-2">
                  {l.label}<span className="font-mono text-xs text-muted">0{i + 1}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <LocaleSwitch label={t("language")} />
            <button type="button" onClick={() => { setOpen(false); openTerminal(); }} className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <SquareTerminal className="h-4 w-4" aria-hidden="true" />{t("terminal")}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
