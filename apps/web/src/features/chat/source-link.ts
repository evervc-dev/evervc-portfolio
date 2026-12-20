import type { ChatSource } from "@/lib/types";

/** El índice de la IA está en español: proyectos y perfil existen en ambos idiomas, un artículo solo en el suyo. */
export const sourceHref = (s: Pick<ChatSource, "type" | "url">, locale: string) =>
  s.type === "POST" ? s.url : s.url.replace(/^\/(es|en)(?=[/#?]|$)/, `/${locale}`);
