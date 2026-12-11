"use client";
import { LayoutGrid, Newspaper, Rss, Search, Sparkles, SquareTerminal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { GithubIcon } from "@/components/brand/social-icons";
import { buttonStyles } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { useUi } from "./ui-store";

/** Menú bento (⊞): rejilla de accesos rápidos a las herramientas del sitio. */
export function BentoMenu() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const { openChat, openCommand, openTerminal } = useUi();
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLElement>("[data-tile]")?.focus();
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const run = (fn: () => void) => () => { setOpen(false); fn(); };
  const tile = "flex flex-col items-center justify-center gap-2 text-center whitespace-nowrap rounded-[var(--radius-md)] p-3 text-xs text-muted transition-colors hover:bg-surface-2 hover:text-fg focus-visible:bg-surface-2 focus-visible:text-fg focus-visible:outline-none";
  const icon = (node: ReactNode) => <span className="grid h-10 w-10 place-items-center rounded-[var(--radius-md)] border border-line bg-bg text-primary">{node}</span>;

  return (
    <div ref={root} className="relative">
      <button type="button" aria-label={t("apps")} aria-expanded={open} aria-haspopup="true" aria-controls={id}
              onClick={() => setOpen((o) => !o)} className={buttonStyles({ variant: "ghost", size: "icon" })}>
        <LayoutGrid className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
      {open && (
        <div id={id} role="dialog" aria-label={t("apps")}
             className="absolute top-[calc(100%+6px)] right-0 z-50 grid w-[300px] grid-cols-3 gap-1 rounded-[var(--radius-lg)] border border-line bg-bg p-2 shadow-2xl ring-1 ring-black/5 animate-fade-up">
          <button data-tile type="button" className={tile} onClick={run(() => openChat())}>{icon(<Sparkles className="h-5 w-5" />)}{t("assistant")}</button>
          <button data-tile type="button" className={tile} onClick={run(openCommand)}>{icon(<Search className="h-5 w-5" />)}{t("search")}</button>
          <button data-tile type="button" className={tile} onClick={run(openTerminal)}>{icon(<SquareTerminal className="h-5 w-5" />)}Terminal</button>
          <Link data-tile href="/blog" className={tile} onClick={() => setOpen(false)}>{icon(<Newspaper className="h-5 w-5" />)}{t("blog")}</Link>
          <a data-tile href={`/${locale}/blog/rss.xml`} className={tile}>{icon(<Rss className="h-5 w-5" />)}{t("rss")}</a>
          <a data-tile href="https://github.com/evervc-dev/evervc-portfolio" target="_blank" rel="noreferrer" className={tile}>{icon(<GithubIcon className="h-5 w-5" />)}{t("source")}</a>
        </div>
      )}
    </div>
  );
}
