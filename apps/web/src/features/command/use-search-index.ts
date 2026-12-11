"use client";
import { useEffect, useState } from "react";
import { env } from "@/lib/env";
import type { Page, PostCard, ProjectCard } from "@/lib/types";

export interface SearchIndex { projects: ProjectCard[]; posts: PostCard[] }

const cache = new Map<string, SearchIndex>();

/** Índice ligero para ⌘K y la terminal: se descarga una vez por idioma y se cachea en memoria. */
export function useSearchIndex(locale: string, enabled: boolean) {
  const [data, setData] = useState<SearchIndex | null>(cache.get(locale) ?? null);
  useEffect(() => {
    if (!enabled || cache.has(locale)) return;
    let alive = true;
    Promise.all([
      fetch(`${env.publicApiUrl}/api/v1/public/projects?locale=${locale}`).then((r) => (r.ok ? r.json() : [])),
      fetch(`${env.publicApiUrl}/api/v1/public/posts?locale=${locale}&size=50`).then((r) => (r.ok ? r.json() : { items: [] })),
    ])
      .then(([projects, posts]: [ProjectCard[], Page<PostCard>]) => {
        const idx = { projects, posts: posts.items };
        cache.set(locale, idx);
        if (alive) setData(idx);
      })
      .catch(() => alive && setData({ projects: [], posts: [] }));
    return () => { alive = false; };
  }, [locale, enabled]);
  return data;
}
