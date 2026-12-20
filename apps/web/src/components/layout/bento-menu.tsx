"use client";
import { Mail, Rss, Search, Sparkles, SquareTerminal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { GithubIcon } from "@/components/brand/social-icons";
import { Link } from "@/i18n/navigation";
import { useUi } from "./ui-store";

/**
 * Bento de accesos rápidos (rejilla 3×2). Vive dentro del menú móvil: las herramientas
 * secundarias no compiten con la navegación principal en el header.
 */
export function BentoGrid({ onPick, sourceUrl }: { onPick: () => void; sourceUrl: string }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const { ai, openChat, openCommand, openTerminal } = useUi();
  const run = (fn: () => void) => () => { onPick(); fn(); };
  const tile = "flex min-h-24 flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line bg-surface p-3 text-center text-sm text-muted transition-colors hover:text-fg focus-visible:text-fg";
  const icon = (node: ReactNode) => <span className="text-primary [&>svg]:h-5 [&>svg]:w-5" aria-hidden="true">{node}</span>;

  return (
    <div aria-label={t("apps")} role="group" className="grid grid-cols-3 gap-2">
      {ai && <button type="button" className={tile} onClick={run(() => openChat())}>{icon(<Sparkles />)}{t("assistant")}</button>}
      <button type="button" className={tile} onClick={run(openCommand)}>{icon(<Search />)}{t("search")}</button>
      <button type="button" className={tile} onClick={run(openTerminal)}>{icon(<SquareTerminal />)}Terminal</button>
      <Link href="/#contact" className={tile} onClick={onPick}>{icon(<Mail />)}{t("contact")}</Link>
      <a href={`/${locale}/blog/rss.xml`} className={tile}>{icon(<Rss />)}{t("rss")}</a>
      <a href={sourceUrl} target="_blank" rel="noreferrer" className={tile}>{icon(<GithubIcon />)}{t("source")}</a>
    </div>
  );
}
