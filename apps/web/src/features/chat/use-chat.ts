"use client";
import { useCallback, useRef, useState } from "react";
import { env } from "@/lib/env";
import { readSse } from "@/lib/sse";
import type { ChatSource } from "@/lib/types";

export interface ChatMessage { id: string; role: "user" | "assistant"; content: string; sources?: ChatSource[]; error?: boolean; pending?: boolean }

const SESSION_KEY = "evervc.chat.session";

function sessionId() {
  if (typeof window === "undefined") return undefined;
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) { id = crypto.randomUUID().slice(0, 16); sessionStorage.setItem(SESSION_KEY, id); }
  return id;
}

/** Conversación con el asistente RAG. Consume SSE: sources → token* → done | error. */
export function useChat(locale: string, getTurnstileToken?: () => Promise<string | null>) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const patch = (id: string, fn: (m: ChatMessage) => ChatMessage) =>
    setMessages((ms) => ms.map((m) => (m.id === id ? fn(m) : m)));

  const ask = useCallback(async (question: string, messages: ChatMessage[], errors: { generic: string; rateLimited: string }) => {
    const q = question.trim();
    if (!q || busy) return;
    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", content: q };
    const botId = crypto.randomUUID();
    const history = messages.filter((m) => !m.error).slice(-6).map(({ role, content }) => ({ role, content }));
    setMessages((ms) => [...ms, userMsg, { id: botId, role: "assistant", content: "", pending: true }]);
    setBusy(true);
    abort.current = new AbortController();
    try {
      const token = (await getTurnstileToken?.()) ?? "";
      const res = await fetch(`${env.publicApiUrl}/api/v1/public/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream", ...(token ? { "X-Turnstile-Token": token } : {}) },
        body: JSON.stringify({ question: q, locale, sessionId: sessionId(), history }),
        signal: abort.current.signal,
      });
      if (res.status === 429) throw new Error(errors.rateLimited);
      if (!res.ok) throw new Error(errors.generic);
      for await (const ev of readSse(res)) {
        if (ev.event === "sources") patch(botId, (m) => ({ ...m, sources: JSON.parse(ev.data || "[]") as ChatSource[] }));
        else if (ev.event === "token") patch(botId, (m) => ({ ...m, pending: false, content: m.content + ev.data }));
        else if (ev.event === "error") patch(botId, (m) => ({ ...m, pending: false, error: true, content: locale === "es" && ev.data ? ev.data : errors.generic }));
      }
      patch(botId, (m) => ({ ...m, pending: false }));
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      patch(botId, (m) => ({ ...m, pending: false, error: true, content: (e as Error).message || errors.generic }));
    } finally {
      setBusy(false);
    }
  }, [busy, locale, getTurnstileToken]);

  const reset = useCallback(() => { abort.current?.abort(); setMessages([]); setBusy(false); }, []);

  return { messages, busy, ask, reset };
}
