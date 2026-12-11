import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import { env } from "@/lib/env";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, esProjects] = await Promise.all([api.sitemap(), api.projects("es")]);
  const statics = ["", "/projects", "/blog"].flatMap((p) => ["es", "en"].map((l) => ({
    url: `${env.siteUrl}/${l}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8,
    alternates: { languages: { es: `${env.siteUrl}/es${p}`, en: `${env.siteUrl}/en${p}` } },
  })));
  const projects = (esProjects ?? []).flatMap((p) => ["es", "en"].map((l) => ({ url: `${env.siteUrl}/${l}/projects/${p.slug}`, priority: 0.7 })));
  const articles = (posts ?? []).map((p) => ({ url: `${env.siteUrl}/${p.locale}/blog/${p.slug}`, lastModified: p.updatedAt, priority: 0.7 }));
  return [...statics, ...projects, ...articles];
}
