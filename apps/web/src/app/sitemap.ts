import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { activeLocales, i18nEnabled } from "@/i18n/routing";
import { api } from "@/lib/api";
import { env } from "@/lib/env";

export const revalidate = 3600;

/** Solo los idiomas publicados (con la traducción en pausa, solo /es). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Se genera al pedirlo, no en el build (en CI no hay API); las lecturas siguen cacheadas por etiqueta.
  await connection();
  const [posts, esProjects] = await Promise.all([api.sitemap(), api.projects("es")]);
  const statics = ["", "/projects", "/blog"].flatMap((p) => activeLocales.map((l) => ({
    url: `${env.siteUrl}/${l}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8,
    ...(i18nEnabled && { alternates: { languages: { es: `${env.siteUrl}/es${p}`, en: `${env.siteUrl}/en${p}` } } }),
  })));
  const projects = (esProjects ?? []).flatMap((p) => activeLocales.map((l) => ({ url: `${env.siteUrl}/${l}/projects/${p.slug}`, priority: 0.7 })));
  const articles = (posts ?? [])
    .filter((p) => (activeLocales as readonly string[]).includes(p.locale))
    .map((p) => ({ url: `${env.siteUrl}/${p.locale}/blog/${p.slug}`, lastModified: p.updatedAt, priority: 0.7 }));
  const legal = activeLocales.map((l) => ({ url: `${env.siteUrl}/${l}/privacy`, changeFrequency: "yearly" as const, priority: 0.2 }));
  return [...statics, ...projects, ...articles, ...legal];
}
