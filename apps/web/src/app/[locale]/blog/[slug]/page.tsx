import { ArrowLeft, Languages } from "lucide-react";
import { Lightbox } from "@/components/ui/lightbox";
import { SmartImage } from "@/components/ui/smart-image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { env } from "@/lib/env";
import { extractToc, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Markdown } from "@/features/blog/markdown";
import { Toc } from "@/features/blog/toc";
import { Engagement } from "@/features/blog/engagement";
import { i18nEnabled } from "@/i18n/routing";
import { PostCard } from "@/features/blog/post-card";

export const revalidate = 3600;

/** ISR bajo demanda: nada se prerenderiza en el build, cada página se genera en su primera visita y se cachea. */
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await api.post(slug, locale);
  if (!post) return {};
  const languages = Object.fromEntries(Object.entries(post.translations).map(([l, s]) => [l, `/${l}/blog/${s}`]));
  return {
    title: post.title,
    description: post.seoDescription ?? post.excerpt,
    alternates: { canonical: `/${locale}/blog/${slug}`, ...(i18nEnabled && { languages }) },
    openGraph: { type: "article", title: post.title, description: post.seoDescription ?? post.excerpt, publishedTime: post.publishedAt, modifiedTime: post.updatedAt, tags: post.tags.map((t) => t.name) },
  };
}

export default async function PostPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [post, t, portfolio] = await Promise.all([api.post(slug, locale), getTranslations("blog"), api.portfolio(locale)]);
  if (!post) notFound();
  const toc = extractToc(post.contentMd);
  const other = i18nEnabled ? Object.entries(post.translations).find(([l]) => l !== locale) : undefined;
  // Datos estructurados para Google (rich results de artículo)
  const jsonLd = {
    "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description: post.excerpt,
    datePublished: post.publishedAt, dateModified: post.updatedAt, inLanguage: locale, image: post.coverImageUrl ?? undefined,
    author: { "@type": "Person", name: portfolio?.profile.fullName ?? "Ever", url: env.siteUrl }, mainEntityOfPage: `${env.siteUrl}/${locale}/blog/${slug}`,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="container-grid gap-y-6 pt-16 pb-10 md:pt-24">
        <div className="col-span-full flex flex-wrap items-center justify-between gap-3">
          <Link href="/blog" className="inline-flex items-center gap-2 text-sm text-muted hover:text-fg"><ArrowLeft className="h-4 w-4" aria-hidden="true" />{t("back")}</Link>
          {other && (
            <Link href={`/blog/${other[1]}`} locale={other[0] as "es" | "en"} className="inline-flex items-center gap-2 text-sm text-primary hover:underline">
              <Languages className="h-4 w-4" aria-hidden="true" />{t("translation")}
            </Link>
          )}
        </div>
        <div className="col-span-4 space-y-5 md:col-span-8 lg:col-span-9">
          <div className="flex flex-wrap gap-1.5">{post.tags.map((tag) => <Link key={tag.slug} href={`/blog?tag=${tag.slug}`}><Badge tone="brand">{tag.name}</Badge></Link>)}</div>
          <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance md:text-[56px]">{post.title}</h1>
          <p className="max-w-2xl text-xl text-muted">{post.excerpt}</p>
          <p className="font-mono text-xs text-muted"><time dateTime={post.publishedAt}>{formatDate(post.publishedAt, locale, { dateStyle: "long" })}</time> · {t("readingTime", { minutes: post.readingTimeMin })}</p>
        </div>
      </header>
      {post.coverImageUrl && (
        <div className="container-grid">
          <Lightbox src={post.coverImageUrl} alt={post.title} className="col-span-full">
            <span className="relative block aspect-[21/9] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface">
              <SmartImage src={post.coverImageUrl} alt="" fill priority sizes="1200px" className="object-cover transition-transform duration-500 group-hover/lb:scale-[1.01]" />
            </span>
          </Lightbox>
        </div>
      )}
      <div className="container-grid gap-y-10 py-14">
        <aside className="col-span-4 md:col-span-8 lg:order-last lg:col-span-3 lg:col-start-10">
          <div className="lg:sticky lg:top-24"><Toc items={toc} title={t("toc")} /></div>
        </aside>
        <div className="col-span-4 space-y-12 md:col-span-8 lg:col-span-8">
          <div className="prose prose-lg max-w-none dark:prose-invert prose-headings:scroll-mt-24 prose-headings:tracking-tight prose-a:text-primary">
            <Markdown source={post.contentMd} />
          </div>
          <Engagement slug={post.slug} locale={locale} title={post.title} />
        </div>
      </div>
      {post.related.length > 0 && (
        <section className="border-t border-line py-20" aria-labelledby="related-title">
          <div className="container-grid gap-y-6">
            <h2 id="related-title" className="col-span-full text-2xl font-semibold">{t("related")}</h2>
            {post.related.map((r) => <div key={r.slug} className="col-span-4 lg:col-span-4"><PostCard post={r} /></div>)}
          </div>
        </section>
      )}
    </article>
  );
}
