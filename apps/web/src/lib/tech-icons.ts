import * as simpleIcons from "simple-icons";

export interface TechIcon { title: string; path: string; hex: string }

/** Índice por slug de simple-icons (CC0). Solo se usa en componentes de servidor: no llega al bundle del cliente. */
const bySlug = new Map<string, TechIcon>(
  Object.values(simpleIcons)
    .filter((i): i is (typeof i & { slug: string; path: string; hex: string; title: string }) => typeof i === "object" && i !== null && "slug" in i)
    .map((i) => [i.slug, { title: i.title, path: i.path, hex: i.hex }]),
);

/** Nombres habituales que no coinciden con el slug (o cuya marca no está en simple-icons). */
const ALIASES: Record<string, string> = {
  java: "openjdk",
  "jwt/2fa": "jsonwebtokens",
  jwt: "jsonwebtokens",
  "springai/rag": "spring",
  springai: "spring",
  "minio/s3": "minio",
  postgres: "postgresql",
  tailwind: "tailwindcss",
  node: "nodedotjs",
  nodejs: "nodedotjs",
  vue: "vuedotjs",
  csharp: "dotnet",
  "c#": "dotnet",
  "c++": "cplusplus",
  gemini: "googlegemini",
  githubactions: "githubactions",
  k8s: "kubernetes",
  aws: "amazonaws",
};

/** Normaliza como simple-icons: minúsculas, sin espacios, "." → "dot", "+" → "plus". */
export function slugify(name: string): string {
  const base = name.toLowerCase().replace(/\s+/g, "");
  return ALIASES[base] ?? base.replace(/\./g, "dot").replace(/\+/g, "plus").replace(/[^a-z0-9]/g, "");
}

/** Ícono de una tecnología: primero el slug que se guardó en el panel, luego el nombre. null → usar un ícono genérico. */
export function techIcon(name: string, slug?: string | null): TechIcon | null {
  return (slug && bySlug.get(slug.trim().toLowerCase())) || bySlug.get(slugify(name)) || null;
}

/** Los colores de marca muy oscuros (#000 de Next.js, JWT…) desaparecen sobre fondo oscuro: se usa el color del texto. */
export function isTooDark(hex: string): boolean {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! < 0.12;
}
