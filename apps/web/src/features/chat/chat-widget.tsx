"use client";
import { ArrowUp, Award, Bot, BriefcaseBusiness, FileText, FolderGit2, GraduationCap, Layers, MessageSquareQuote, RotateCcw, Sparkles, UserRound, X, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { Fab } from "@/components/ui/fab";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { useUi } from "@/components/layout/ui-store";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { getTurnstileToken } from "@/lib/turnstile";
import type { ChatSource } from "@/lib/types";
import { sourceHref } from "./source-link";
import { useChat, type ChatMessage } from "./use-chat";

/** En páginas de una sola tarea (escribir una recomendación) el asistente no se muestra: no compite con el formulario. */
const HIDDEN_ON = ["/recommend/"];

export function ChatWidget() {
  const pathname = usePathname();
  const { ai } = useUi();
  if (!ai || HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;
  return <ChatWidgetInner />;
}

function ChatWidgetInner() {
  const t = useTranslations("chat");
  const locale = useLocale();
  const { panel, chatSeed, openChat, close } = useUi();
  const open = panel === "chat";
  const { messages, busy, ask, reset } = useChat(locale, getTurnstileToken);
  const [input, setInput] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const seeded = useRef<string | null>(null);
  const errors = { generic: t("error"), rateLimited: t("rateLimited") };

  useEffect(() => {
    if (open && chatSeed && seeded.current !== chatSeed) {
      seeded.current = chatSeed;
      void ask(chatSeed, messages, errors);
    }
    if (open) setTimeout(() => field.current?.focus(), 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chatSeed]);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  // En móvil el chat ocupa casi toda la pantalla: la página de fondo no debe desplazarse mientras está abierto
  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 767px)").matches) return;
    const { body, documentElement: html } = document;
    const prevBody = body.style.overflow;
    const prevHtml = html.style.overflow;
    body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    return () => { body.style.overflow = prevBody; html.style.overflow = prevHtml; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;
    void ask(input, messages, errors);
    setInput("");
  };

  const suggestions = t.raw("suggestions") as string[];

  return (
    <>
      {!open && (
        <Fab aria-label={t("open")} onClick={() => openChat()} className="group">
          <Sparkles className="h-6 w-6 transition-transform group-hover:rotate-12" aria-hidden="true" />
        </Fab>
      )}
      {open && (
        <section role="dialog" aria-modal="false" aria-label={t("title")}
          className="fixed inset-x-3 bottom-3 z-50 flex h-[min(640px,calc(100dvh-1.5rem))] touch-pan-y flex-col overscroll-contain overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface shadow-2xl animate-fade-up md:inset-x-auto md:right-8 md:bottom-8 md:w-[420px]">
          <header className="flex items-center gap-3 border-b border-line px-4 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-[var(--radius-sm)] bg-primary/12 text-primary"><Bot className="h-5 w-5" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold">{t("title")}</h2>
              <p className="truncate text-xs text-muted">{t("subtitle")}</p>
            </div>
            {messages.length > 0 && (
              <Tooltip content={t("clear")} side="bottom">
                <button type="button" aria-label={t("clear")} onClick={reset} className={buttonStyles({ variant: "ghost", size: "icon", className: "h-9 w-9" })}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </Tooltip>
            )}
            <button type="button" aria-label={t("close")} onClick={close} className={buttonStyles({ variant: "ghost", size: "icon", className: "h-9 w-9" })}>
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div ref={list} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3 pt-4">
                <p className="text-sm text-muted">{t("placeholder")}</p>
                <ul className="space-y-2">
                  {suggestions.map((s) => (
                    <li key={s}>
                      <button type="button" onClick={() => void ask(s, messages, errors)}
                        className="w-full rounded-[var(--radius-md)] border border-line px-3 py-2.5 text-left text-sm transition-colors hover:border-primary/50 hover:bg-surface-2">
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {messages.map((m) => <Bubble key={m.id} m={m} thinking={t("thinking")} sourcesLabel={t("sources")} />)}
          </div>

          <form onSubmit={submit} className="border-t border-line p-3">
            <div className="flex items-end gap-2 rounded-[var(--radius-md)] border border-line bg-bg px-3 py-2 focus-within:border-primary">
              <label htmlFor="chat-input" className="sr-only">{t("placeholder")}</label>
              <textarea id="chat-input" ref={field} rows={1} maxLength={500} value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
                placeholder={t("placeholder")}
                className="max-h-32 min-h-[28px] flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-muted" />
              <button type="submit" disabled={busy || !input.trim()} aria-label={t("send")}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-primary text-primary-fg disabled:opacity-40">
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 px-1 text-[11px] leading-snug text-muted">{t("disclaimer")}</p>
          </form>
        </section>
      )}
    </>
  );
}

function Bubble({ m, thinking, sourcesLabel }: { m: ChatMessage; thinking: string; sourcesLabel: string }) {
  const locale = useLocale();
  const t = useTranslations("chat.sourceTitles");
  if (m.role === "user") {
    return <div className="ml-auto w-fit max-w-[85%] rounded-[var(--radius-md)] rounded-br-sm bg-primary px-3.5 py-2 text-sm text-primary-fg">{m.content}</div>;
  }
  return (
    <div className="max-w-[92%] space-y-2">
      <div className={cn("rounded-[var(--radius-md)] rounded-bl-sm border px-3.5 py-2.5 text-sm", m.error ? "border-danger/40 bg-danger/5 text-danger" : "border-line bg-surface-2")}>
        {m.pending ? (
          <span className="inline-flex items-center gap-2 text-muted">
            <span className="flex gap-1" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" style={{ animationDelay: `${i * 120}ms` }} />)}</span>
            {thinking}
          </span>
        ) : (
          <div className="prose prose-sm max-w-none text-fg dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5">
            <ReactMarkdown rehypePlugins={[rehypeSanitize]}>{m.content}</ReactMarkdown>
          </div>
        )}
      </div>
      {m.sources && m.sources.length > 0 && !m.pending && (
        <div className="space-y-1.5">
          <p className="eyebrow">{sourcesLabel}</p>
          <ol className="flex flex-wrap gap-1.5">
            {m.sources.map((s, i) => (
              <li key={`${i}-${s.url}`}>
                <a href={sourceHref(s, locale)} className="inline-flex max-w-[260px] items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-xs hover:border-primary/50">
                  <Badge tone="brand" className="px-1.5 py-0 font-mono">{i + 1}</Badge>
                  <SourceIcon type={s.type} />
                  <span className="truncate">{locale === "es" || s.type === "POST" || s.type === "PROJECT" ? s.title : t(s.type)}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

const SOURCE_ICONS: Record<ChatSource["type"], LucideIcon> = {
  POST: FileText,
  PROJECT: FolderGit2,
  PROFILE: UserRound,
  EXPERIENCE: BriefcaseBusiness,
  CERTIFICATION: Award,
  SKILLS: Layers,
  EDUCATION: GraduationCap,
  RECOMMENDATION: MessageSquareQuote,
};

function SourceIcon({ type }: { type: ChatSource["type"] }) {
  const Icon = SOURCE_ICONS[type] ?? FileText;
  return <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />;
}
