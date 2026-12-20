import type { SearchIndex } from "@/features/command/use-search-index";
import { i18nEnabled } from "@/i18n/routing";

/** `row`: dos columnas (comando · descripción); en pantallas estrechas la descripción baja a la línea siguiente. */
export type Line = { kind: "in" | "out" | "err" | "ascii" | "link" | "row"; text: string; href?: string; aside?: string };

export interface TerminalContext {
  locale: string;
  /** Sin asistente, «ask» no existe. */
  ai: boolean;
  index: SearchIndex | null;
  navigate: (href: string) => void;
  setTheme: (t: "light" | "dark") => void;
  setLocale: (l: "es" | "en") => void;
  ask: (q: string) => void;
  exit: () => void;
}

/** neofetch: logo e info van en bloques separados; la terminal los pone lado a lado o apilados según el ancho. */
const LOGO = String.raw` .--        /\
 |         /  \
 |        /    \
 |       /      \
 '--    /        \ __`;

const INFO = `evervc.dev
──────────────────────
os     arch linux (btw)
role   backend · cloud
stack  java · spring · docker
infra  coolify · cloudflare
ai     spring-ai · pgvector`;

const TEXT = {
  es: {
    help: {
      help: "lista de comandos", whoami: "quién soy", neofetch: "info del sistema (con estilo)", ls: "listar proyectos o artículos",
      cat: "resumen de un proyecto", open: "abrir un proyecto o artículo", stack: "mi stack", ask: "pregúntale a la IA", theme: "cambiar tema",
      lang: "cambiar idioma", contact: "cómo contactarme", clear: "limpiar pantalla", exit: "salir del modo terminal",
    },
    question: "pregunta", welcome: "escribe 'help' para ver los comandos.", input: "Comando", close: "Cerrar terminal",
    whoami: "ever — backend & cloud developer. construyo APIs seguras y las despliego yo mismo.",
    empty: "(vacío)", missing: "no existe", opening: "abriendo", usage: "uso", assistant: "abriendo el asistente…", theme: "tema", lang: "idioma",
    sudo: "buen intento. este incidente será reportado a /dev/null", rm: "permiso denegado. el portafolio se queda.",
    unknown: "comando no encontrado. prueba 'help'.",
  },
  en: {
    help: {
      help: "list of commands", whoami: "who I am", neofetch: "system info (with style)", ls: "list projects or posts",
      cat: "project summary", open: "open a project or post", stack: "my stack", ask: "ask the AI", theme: "switch theme",
      lang: "switch language", contact: "how to reach me", clear: "clear the screen", exit: "leave terminal mode",
    },
    question: "question", welcome: "type 'help' to see the commands.", input: "Command", close: "Close terminal",
    whoami: "ever — backend & cloud developer. I build secure APIs and deploy them myself.",
    empty: "(empty)", missing: "not found", opening: "opening", usage: "usage", assistant: "opening the assistant…", theme: "theme", lang: "language",
    sudo: "nice try. this incident will be reported to /dev/null", rm: "permission denied. the portfolio stays.",
    unknown: "command not found. try 'help'.",
  },
} as const;

export const terminalText = (locale: string) => (locale === "en" ? TEXT.en : TEXT.es);

const COMMANDS = ["help", "whoami", "neofetch", "ls", "cat", "open", "stack", "ask", "theme", ...(i18nEnabled ? (["lang"] as const) : []), "contact", "clear", "exit"] as const;
const usage = (c: (typeof COMMANDS)[number], question: string) =>
  ({ ls: "ls projects | ls posts", cat: "cat <slug>", open: "open <slug>", ask: `ask <${question}>`, theme: "theme dark|light", lang: "lang es|en" } as Record<string, string>)[c] ?? c;

const available = (ai: boolean) => COMMANDS.filter((c) => ai || c !== "ask");

/** Intérprete puro (sin React): recibe la línea y devuelve la salida. Fácil de testear. */
export function run(input: string, ctx: TerminalContext): Line[] | "clear" {
  const [cmd = "", ...args] = input.trim().split(/\s+/);
  const arg = args.join(" ");
  const out = (text: string): Line => ({ kind: "out", text });
  const projects = ctx.index?.projects ?? [];
  const posts = ctx.index?.posts ?? [];
  const t = terminalText(ctx.locale);

  switch (cmd.toLowerCase()) {
    case "":
      return [];
    case "help":
      return available(ctx.ai).map((c) => ({ kind: "row", text: usage(c, t.question), aside: t.help[c] }));
    case "whoami":
      return [out(t.whoami)];
    case "neofetch":
      return [{ kind: "ascii", text: LOGO, aside: ctx.ai ? INFO : INFO.replace(/\nai .*/, "") }];
    case "ls":
      if (arg === "projects" || arg === "proyectos") return projects.length ? projects.map((p): Line => ({ kind: "row", text: p.slug, aside: p.health.state.toLowerCase() })) : [out(`  ${t.empty}`)];
      if (arg === "posts" || arg === "blog") return posts.length ? posts.map((p) => out(`  ${p.slug}`)) : [out(`  ${t.empty}`)];
      return [out("projects/  posts/  cv.pdf")];
    case "cat": {
      const p = projects.find((x) => x.slug === arg);
      if (!p) return [{ kind: "err", text: `cat: ${arg || "?"}: ${t.missing}` }];
      return [out(`# ${p.title}`), out(p.summary), out(`stack: ${p.techStack.join(", ")}`)];
    }
    case "open": {
      const p = projects.find((x) => x.slug === arg);
      const b = posts.find((x) => x.slug === arg);
      if (!p && !b) return [{ kind: "err", text: `open: ${arg || "?"}: ${t.missing}` }];
      const href = p ? `/projects/${arg}` : `/blog/${arg}`;
      ctx.navigate(href);
      ctx.exit();
      return [out(`${t.opening} ${href}…`)];
    }
    case "stack": {
      const all = [...new Set(projects.flatMap((p) => p.techStack))];
      return [out(all.length ? all.join(" · ") : "java · spring boot · postgresql · docker · next.js")];
    }
    case "ask":
      if (!ctx.ai) return [{ kind: "err", text: `${cmd}: ${t.unknown}` }];
      if (!arg) return [{ kind: "err", text: `${t.usage}: ask <${t.question}>` }];
      ctx.ask(arg);
      return [out(t.assistant)];
    case "theme":
      if (arg !== "dark" && arg !== "light") return [{ kind: "err", text: `${t.usage}: theme dark|light` }];
      ctx.setTheme(arg);
      return [out(`${t.theme} → ${arg}`)];
    case "lang":
      if (!i18nEnabled) return [{ kind: "out", text: "por ahora el sitio está solo en español." }];
      if (arg !== "es" && arg !== "en") return [{ kind: "err", text: `${t.usage}: lang es|en` }];
      ctx.setLocale(arg);
      return [out(`${t.lang} → ${arg}`)];
    case "contact":
      return [{ kind: "link", text: "github.com/evervc-dev", href: "https://github.com/evervc-dev" }];
    case "clear":
      return "clear";
    case "exit":
    case "q":
      ctx.exit();
      return [];
    case "sudo":
      return [{ kind: "err", text: t.sudo }];
    case "rm":
      return [{ kind: "err", text: `rm: ${t.rm}` }];
    default:
      return [{ kind: "err", text: `${cmd}: ${t.unknown}` }];
  }
}

/** Autocompletado con Tab. */
export function complete(input: string, index: SearchIndex | null, ai = true): string {
  const parts = input.split(" ");
  if (parts.length === 1) {
    const m = available(ai).find((c) => c.startsWith(parts[0]!));
    return m ? m + " " : input;
  }
  const [cmd, partial = ""] = parts;
  if (cmd === "cat" || cmd === "open") {
    const slugs = [...(index?.projects ?? []).map((p) => p.slug), ...(cmd === "open" ? (index?.posts ?? []).map((p) => p.slug) : [])];
    const m = slugs.find((s) => s.startsWith(partial));
    return m ? `${cmd} ${m}` : input;
  }
  return input;
}
