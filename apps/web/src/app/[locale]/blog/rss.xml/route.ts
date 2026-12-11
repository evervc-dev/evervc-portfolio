import { api } from "@/lib/api";
import { env } from "@/lib/env";

export const revalidate = 3600;

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

/** Feed RSS por idioma: /es/blog/rss.xml y /en/blog/rss.xml */
export async function GET(_: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const posts = (await api.posts(locale, { size: 30 }))?.items ?? [];
  const items = posts.map((p) => `
    <item>
      <title>${esc(p.title)}</title>
      <link>${env.siteUrl}/${locale}/blog/${p.slug}</link>
      <guid>${env.siteUrl}/${locale}/blog/${p.slug}</guid>
      <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>
      <description>${esc(p.excerpt)}</description>
    </item>`).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>evervc.dev blog</title><link>${env.siteUrl}/${locale}/blog</link><description>evervc.dev</description><language>${locale}</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
