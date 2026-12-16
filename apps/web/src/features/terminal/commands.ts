import type { SearchIndex } from "@/features/command/use-search-index";
import { i18nEnabled } from "@/i18n/routing";

/** `row`: dos columnas (comando · descripción); en pantallas estrechas la descripción baja a la línea siguiente. */
export type Line = { kind: "in" | "out" | "err" | "ascii" | "link" | "row"; text: string; href?: string; aside?: string };

export interface TerminalContext {
  locale: string;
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

export const HELP: [string, string][] = [
  ["help", "lista de comandos"],
  ["whoami", "quién soy"],
  ["neofetch", "info del sistema (con estilo)"],
  ["ls projects | ls posts", "listar proyectos o artículos"],
  ["cat <slug>", "resumen de un proyecto"],
  ["open <slug>", "abrir un proyecto o artículo"],
  ["stack", "mi stack por categoría"],
  ["ask <pregunta>", "pregúntale a la IA"],
  ["theme dark|light", "cambiar tema"],
  ...(i18nEnabled ? [["lang es|en", "cambiar idioma"] as [string, string]] : []),
  ["contact", "cómo contactarme"],
  ["clear", "limpiar pantalla"],
  ["exit", "salir del modo terminal"],
];

/** Intérprete puro (sin React): recibe la línea y devuelve la salida. Fácil de testear. */
export function run(input: string, ctx: TerminalContext): Line[] | "clear" {
  const [cmd = "", ...args] = input.trim().split(/\s+/);
  const arg = args.join(" ");
  const out = (text: string): Line => ({ kind: "out", text });
  const projects = ctx.index?.projects ?? [];
  const posts = ctx.index?.posts ?? [];

  switch (cmd.toLowerCase()) {
    case "":
      return [];
    case "help":
      return HELP.map(([c, d]) => ({ kind: "row", text: c, aside: d }));
    case "whoami":
      return [out("ever — backend & cloud developer. construyo APIs seguras y las despliego yo mismo.")];
    case "neofetch":
      return [{ kind: "ascii", text: LOGO, aside: INFO }];
    case "ls":
      if (arg === "projects" || arg === "proyectos") return projects.length ? projects.map((p): Line => ({ kind: "row", text: p.slug, aside: p.health.state.toLowerCase() })) : [out("  (vacío)")];
      if (arg === "posts" || arg === "blog") return posts.length ? posts.map((p) => out(`  ${p.slug}`)) : [out("  (vacío)")];
      return [out("projects/  posts/  cv.pdf")];
    case "cat": {
      const p = projects.find((x) => x.slug === arg);
      if (!p) return [{ kind: "err", text: `cat: ${arg || "?"}: no existe` }];
      return [out(`# ${p.title}`), out(p.summary), out(`stack: ${p.techStack.join(", ")}`)];
    }
    case "open": {
      const p = projects.find((x) => x.slug === arg);
      const b = posts.find((x) => x.slug === arg);
      if (!p && !b) return [{ kind: "err", text: `open: ${arg || "?"}: no existe` }];
      const href = p ? `/projects/${arg}` : `/blog/${arg}`;
      ctx.navigate(href);
      ctx.exit();
      return [out(`abriendo ${href}…`)];
    }
    case "stack": {
      const all = [...new Set(projects.flatMap((p) => p.techStack))];
      return [out(all.length ? all.join(" · ") : "java · spring boot · postgresql · docker · next.js")];
    }
    case "ask":
      if (!arg) return [{ kind: "err", text: "uso: ask <pregunta>" }];
      ctx.ask(arg);
      return [out("abriendo el asistente…")];
    case "theme":
      if (arg !== "dark" && arg !== "light") return [{ kind: "err", text: "uso: theme dark|light" }];
      ctx.setTheme(arg);
      return [out(`tema → ${arg}`)];
    case "lang":
      if (!i18nEnabled) return [{ kind: "out", text: "por ahora el sitio está solo en español." }];
      if (arg !== "es" && arg !== "en") return [{ kind: "err", text: "uso: lang es|en" }];
      ctx.setLocale(arg);
      return [out(`idioma → ${arg}`)];
    case "contact":
      return [{ kind: "link", text: "github.com/evervc-dev", href: "https://github.com/evervc-dev" }];
    case "clear":
      return "clear";
    case "exit":
    case "q":
      ctx.exit();
      return [];
    case "sudo":
      return [{ kind: "err", text: "buen intento. este incidente será reportado a /dev/null" }];
    case "rm":
      return [{ kind: "err", text: "rm: permiso denegado. el portafolio se queda." }];
    default:
      return [{ kind: "err", text: `${cmd}: comando no encontrado. prueba 'help'.` }];
  }
}

/** Autocompletado con Tab. */
export function complete(input: string, index: SearchIndex | null): string {
  const parts = input.split(" ");
  if (parts.length === 1) {
    const m = HELP.map(([c]) => c.split(" ")[0]!).find((c) => c.startsWith(parts[0]!));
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
