"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type Panel = "chat" | "command" | "terminal" | null;

interface UiState {
  /** Hay asistente de IA (AI_ENABLED en la API). Si no, nada en la web debe ofrecerlo. */
  ai: boolean;
  panel: Panel;
  chatSeed: string | null;
  openChat: (question?: string) => void;
  openCommand: () => void;
  openTerminal: () => void;
  close: () => void;
}

const Ctx = createContext<UiState | null>(null);

/** Estado global mínimo: qué superposición está abierta (chat, ⌘K o terminal). Solo una a la vez. */
export function UiProvider({ children, ai }: { children: ReactNode; ai: boolean }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [chatSeed, setChatSeed] = useState<string | null>(null);
  const openChat = useCallback((q?: string) => { if (!ai) return; setChatSeed(q ?? null); setPanel("chat"); }, [ai]);
  const openCommand = useCallback(() => setPanel("command"), []);
  const openTerminal = useCallback(() => setPanel("terminal"), []);
  const close = useCallback(() => setPanel(null), []);
  const value = useMemo(() => ({ ai, panel, chatSeed, openChat, openCommand, openTerminal, close }), [ai, panel, chatSeed, openChat, openCommand, openTerminal, close]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUi() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useUi fuera de UiProvider");
  return v;
}
