"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type Panel = "chat" | "command" | "terminal" | null;

interface UiState {
  panel: Panel;
  chatSeed: string | null;
  openChat: (question?: string) => void;
  openCommand: () => void;
  openTerminal: () => void;
  close: () => void;
}

const Ctx = createContext<UiState | null>(null);

/** Estado global mínimo: qué superposición está abierta (chat, ⌘K o terminal). Solo una a la vez. */
export function UiProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [chatSeed, setChatSeed] = useState<string | null>(null);
  const openChat = useCallback((q?: string) => { setChatSeed(q ?? null); setPanel("chat"); }, []);
  const openCommand = useCallback(() => setPanel("command"), []);
  const openTerminal = useCallback(() => setPanel("terminal"), []);
  const close = useCallback(() => setPanel(null), []);
  const value = useMemo(() => ({ panel, chatSeed, openChat, openCommand, openTerminal, close }), [panel, chatSeed, openChat, openCommand, openTerminal, close]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUi() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useUi fuera de UiProvider");
  return v;
}
