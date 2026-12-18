import "server-only";
import { env } from "./env";
import type { Page, Portfolio, SiteSettings, PostCard, PostDetail, ProjectCard, ProjectDetail } from "./types";

/**
 * Lecturas del servidor Next → API (red interna). Caché ISR con etiquetas: la API llama a
 * /api/revalidate con esas etiquetas cuando cambia el contenido. Si la API no responde
 * devolvemos null y la UI muestra estados vacíos en vez de romper la página.
 */
/** Revalidación de seguridad: si el aviso de la API no llega, el contenido se pone al día en ≤ 5 min. */
const SAFETY_REVALIDATE = 300;
/** En `next dev` no se cachea: lo que guardas en el panel se ve al recargar. */
const isDev = process.env.NODE_ENV === "development";

async function get<T>(path: string, tags: string[], revalidate = SAFETY_REVALIDATE): Promise<T | null> {
  try {
    const res = await fetch(`${env.internalApiUrl}/api/v1/public${path}`, {
      next: { tags, revalidate: isDev ? 0 : revalidate },
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`${res.status} ${path}`);
    return (await res.json()) as T;
  } catch (e) {
    console.error("[api]", path, (e as Error).message);
    return null;
  }
}

export const api = {
  site: (locale: string) => get<SiteSettings>(`/site?locale=${locale}`, ["site"]),
  portfolio: (locale: string) => get<Portfolio>(`/portfolio?locale=${locale}`, ["portfolio"]),
  projects: (locale: string) => get<ProjectCard[]>(`/projects?locale=${locale}`, ["portfolio"]),
  project: (slug: string, locale: string) =>
    get<ProjectDetail>(`/projects/${encodeURIComponent(slug)}?locale=${locale}`, ["portfolio", `project:${slug}`]),
  posts: (locale: string, opts: { tag?: string; page?: number; size?: number } = {}) => {
    const q = new URLSearchParams({ locale, page: String(opts.page ?? 0), size: String(opts.size ?? 9) });
    if (opts.tag) q.set("tag", opts.tag);
    return get<Page<PostCard>>(`/posts?${q}`, ["posts"]);
  },
  post: (slug: string, locale: string) =>
    get<PostDetail>(`/posts/${encodeURIComponent(slug)}?locale=${locale}`, ["posts", `post:${locale}:${slug}`]),
  tags: (locale: string) => get<{ slug: string; name: string; posts: number }[]>(`/posts/tags?locale=${locale}`, ["posts"]),
  sitemap: () => get<{ slug: string; locale: string; updatedAt: string }[]>(`/posts/sitemap`, ["posts"]),
};
