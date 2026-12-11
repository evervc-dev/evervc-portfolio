"use client";
import { X } from "lucide-react";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useUi } from "@/components/layout/ui-store";
import { useSearchIndex } from "@/features/command/use-search-index";
import { cn } from "@/lib/cn";
import { complete, run, type Line } from "./commands";

/** Modo terminal: el portafolio entero navegable con comandos. Tab autocompleta, ↑/↓ historial. */
export function Terminal() {
  const { panel, close, openChat, openTerminal } = useUi();
  const open = panel === "terminal";
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { setTheme } = useTheme();
  const index = useSearchIndex(locale, open);
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const field = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);

  // Atajo global: ` o ~ abre la terminal (salvo que se esté escribiendo en un campo)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.key !== "`" && e.key !== "~" && e.code !== "Backquote")) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      if (panel === "terminal") close(); else openTerminal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, close, openTerminal]);

  const ctx = () => ({
    locale, index,
    navigate: (href: string) => router.push(href),
    setTheme: (t: "light" | "dark") => setTheme(t),
    setLocale: (l: "es" | "en") => router.replace(pathname, { locale: l }),
    ask: (q: string) => openChat(q),
    exit: close,
  });

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pantalla de bienvenida al abrir
    if (lines.length === 0) setLines([...run("neofetch", ctx()) as Line[], { kind: "out", text: "escribe 'help' para ver los comandos." }]);
    setTimeout(() => field.current?.focus(), 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => { screen.current?.scrollTo({ top: screen.current.scrollHeight }); }, [lines]);

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const res = run(input, ctx());
      setHistory((h) => (input.trim() ? [input, ...h].slice(0, 50) : h));
      setCursor(-1);
      setLines((ls) => (res === "clear" ? [] : [...ls, { kind: "in", text: input }, ...res]));
      setInput("");
    } else if (e.key === "Tab") {
      e.preventDefault();
      setInput((v) => complete(v, index));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const n = Math.min(cursor + 1, history.length - 1);
      if (n >= 0) { setCursor(n); setInput(history[n]!); }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const n = cursor - 1;
      setCursor(Math.max(n, -1));
      setInput(n >= 0 ? history[n]! : "");
    } else if (e.key === "Escape" || (e.ctrlKey && e.key === "d")) {
      close();
    } else if (e.ctrlKey && e.key === "l") {
      e.preventDefault();
      setLines([]);
    }
  };

  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Terminal" className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-3 backdrop-blur-sm" onClick={close}>
      <div className="flex h-[min(620px,92dvh)] w-[min(960px,100%)] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[#1c2745] bg-[#05080f] font-mono text-[13px] text-[#c9d8ff] shadow-2xl animate-fade-up"
           onClick={(e) => { e.stopPropagation(); field.current?.focus(); }}>
        <div className="flex items-center gap-2 border-b border-[#1c2745] px-4 py-2.5">
          <span className="h-3 w-3 rounded-full bg-[#f87171]" /><span className="h-3 w-3 rounded-full bg-[#fbbf24]" /><span className="h-3 w-3 rounded-full bg-[#34d399]" />
          <span className="ml-3 text-xs text-[#98a3bf]">ever@evervc.dev: ~</span>
          <button type="button" onClick={close} aria-label="Cerrar terminal" className="ml-auto grid h-7 w-7 place-items-center rounded text-[#98a3bf] hover:bg-white/10"><X className="h-4 w-4" aria-hidden="true" /></button>
        </div>
        <div ref={screen} className="flex-1 overflow-y-auto px-4 py-3 leading-relaxed" aria-live="polite">
          {lines.map((l, i) => (
            <div key={i} className={cn("whitespace-pre-wrap", l.kind === "err" && "text-[#f87171]", l.kind === "ascii" && "text-[#5b8cff]")}>
              {l.kind === "in" ? <><span className="text-[#34d399]">➜</span> <span className="text-[#8fb0ff]">~</span> {l.text}</> :
               l.kind === "link" ? <a className="underline" href={l.href} target="_blank" rel="noreferrer">{l.text}</a> : l.text}
            </div>
          ))}
          <div className="flex items-center gap-2">
            <span className="text-[#34d399]">➜</span><span className="text-[#8fb0ff]">~</span>
            <label htmlFor="term-input" className="sr-only">Comando</label>
            <input id="term-input" aria-label="Terminal input" ref={field} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey}
              autoComplete="off" autoCapitalize="off" spellCheck={false}
              className="flex-1 bg-transparent caret-[#5b8cff] outline-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
