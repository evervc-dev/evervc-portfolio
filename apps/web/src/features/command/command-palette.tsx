"use client";
import { Command } from "cmdk";
import { FileText, FolderGit2, Home, Languages, Layers, Moon, Newspaper, Sparkles, SquareTerminal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useSwitchLocale } from "@/components/layout/use-switch-locale";
import { useUi } from "@/components/layout/ui-store";
import { i18nEnabled } from "@/i18n/routing";
import { useSearchIndex } from "./use-search-index";

/** ⌘K: navegación + acciones + "pregúntale a la IA" con lo que escribiste si nada coincide. */
export function CommandPalette() {
  const t = useTranslations("command");
  const nav = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const switchLocale = useSwitchLocale();
  const { ai, panel, openCommand, openChat, openTerminal, close } = useUi();
  const { resolvedTheme, setTheme } = useTheme();
  const open = panel === "command";
  const [query, setQuery] = useState("");
  const index = useSearchIndex(locale, open);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (open) close(); else openCommand(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, openCommand, close]);

  const run = (fn: () => void) => { close(); setQuery(""); fn(); };
  const go = (href: string) => run(() => router.push(href));

  return (
    <Command.Dialog open={open} onOpenChange={(o) => (o ? openCommand() : close())} label={nav("search")}
      overlayClassName="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
      contentClassName="fixed top-[12vh] left-1/2 z-50 w-[min(94vw,640px)] -translate-x-1/2 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface text-fg shadow-2xl animate-fade-up">
      <Command.Input value={query} onValueChange={setQuery} placeholder={t(ai ? "placeholder" : "placeholderNoAi")}
        onKeyDown={(e) => { if (ai && e.key === "Enter" && query.trim() && !document.querySelector("[cmdk-item][data-selected=true]")) run(() => openChat(query)); }}
        className="h-14 w-full border-b border-line bg-transparent px-5 text-base outline-none placeholder:text-muted" />
      <Command.List className="max-h-[60vh] overflow-y-auto p-2 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted">
        <Command.Empty className="px-4 py-8 text-center text-sm text-muted">{t(ai ? "empty" : "emptyNoAi")}</Command.Empty>

        {ai && query.trim().length > 2 && (
          <Command.Group heading="IA">
            <Item onSelect={() => run(() => openChat(query))} icon={<Sparkles />} value={`ask ${query}`}>{t("ask", { query })}</Item>
          </Command.Group>
        )}

        <Command.Group heading={t("pages")}>
          <Item onSelect={() => go("/")} icon={<Home />}>Inicio · Home</Item>
          <Item onSelect={() => go("/projects")} icon={<FolderGit2 />}>{nav("projects")}</Item>
          <Item onSelect={() => go("/#stack")} icon={<Layers />}>{nav("stack")}</Item>
          <Item onSelect={() => go("/blog")} icon={<Newspaper />}>{nav("blog")}</Item>
        </Command.Group>

        {index && index.projects.length > 0 && (
          <Command.Group heading={t("projects")}>
            {index.projects.map((p) => (
              <Item key={p.slug} value={`project ${p.title} ${p.techStack.join(" ")}`} onSelect={() => go(`/projects/${p.slug}`)} icon={<FolderGit2 />}>
                {p.title}<span className="ml-auto truncate pl-3 text-xs text-muted">{p.techStack.slice(0, 3).join(" · ")}</span>
              </Item>
            ))}
          </Command.Group>
        )}

        {index && index.posts.length > 0 && (
          <Command.Group heading={t("posts")}>
            {index.posts.map((p) => (
              <Item key={p.slug} value={`post ${p.title} ${p.tags.map((x) => x.name).join(" ")}`} onSelect={() => go(`/blog/${p.slug}`)} icon={<FileText />}>
                {p.title}
              </Item>
            ))}
          </Command.Group>
        )}

        <Command.Group heading={t("actions")}>
          <Item onSelect={() => run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))} icon={<Moon />}>{t("theme")}</Item>
          {i18nEnabled && <Item onSelect={() => run(() => switchLocale(locale === "es" ? "en" : "es"))} icon={<Languages />}>{t("language")}</Item>}
          <Item onSelect={() => run(openTerminal)} icon={<SquareTerminal />}>{t("terminal")}</Item>
        </Command.Group>
      </Command.List>
      <div className="border-t border-line px-4 py-2.5 font-mono text-[11px] text-muted">{t("hint")}</div>
    </Command.Dialog>
  );
}

function Item({ children, icon, onSelect, value }: { children: React.ReactNode; icon: React.ReactElement; onSelect: () => void; value?: string }) {
  return (
    <Command.Item value={value} onSelect={onSelect}
      className="flex cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm data-[selected=true]:bg-surface-2 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0 [&>svg]:text-muted">
      {icon}{children}
    </Command.Item>
  );
}
