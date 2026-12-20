import { ChevronLeft, ChevronRight, Newspaper } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { hasAi } from "@/lib/site";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PostCard } from "@/features/blog/post-card";
import { TagFilter } from "@/features/blog/tag-filter";
import { i18nEnabled } from "@/i18n/routing";
import { AskAiButton } from "@/features/portfolio/contact-actions";

/** Lee ?tag= y ?page=: se renderiza en cada petición (las lecturas a la API siguen cacheadas por etiqueta). */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ tag?: string; page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [t, site] = await Promise.all([getTranslations({ locale, namespace: "blog" }), api.site(locale)]);
  return { title: site?.texts?.blog?.title || t("title"), description: site?.texts?.blog?.subtitle || t("subtitle"), alternates: { canonical: `/${locale}/blog`, ...(i18nEnabled && { languages: { es: "/es/blog", en: "/en/blog" } }), types: { "application/rss+xml": `/${locale}/blog/rss.xml` } } };
}

export default async function BlogPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { tag, page } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("blog");
  const current = Math.max(0, Number(page ?? 0) || 0);
  const [posts, tags, site] = await Promise.all([api.posts(locale, { tag, page: current }), api.tags(locale), api.site(locale)]);
  const texts = site?.texts?.blog;
  const qs = (p: number) => `/blog?${new URLSearchParams({ ...(tag ? { tag } : {}), page: String(p) })}`;

  return (
    <section className="section">
      <div className="container-grid gap-y-6">
        <header className="col-span-full mb-6 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="eyebrow">{t("eyebrow")}</p>
            <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">{texts?.title || t("title")}</h1>
            <p className="text-lg text-muted">{texts?.subtitle || t("subtitle")}</p>
          </div>
          <TagFilter tags={tags ?? []} current={tag} />
        </header>
        {posts?.items.length ? (
          <>
            {posts.items.map((p) => <div key={p.slug} className="col-span-4 md:col-span-4 lg:col-span-4"><PostCard post={p} /></div>)}
            {posts.totalPages > 1 && (
              <nav aria-label={t("pagination")} className="col-span-full mt-8 flex items-center justify-center gap-3">
                {current > 0 && <Link href={qs(current - 1)} className={buttonStyles({ variant: "secondary", size: "sm" })}><ChevronLeft className="h-4 w-4" aria-hidden="true" />{t("prev")}</Link>}
                <span className="font-mono text-xs text-muted">{t("page", { page: current + 1, total: posts.totalPages })}</span>
                {current + 1 < posts.totalPages && <Link href={qs(current + 1)} className={buttonStyles({ variant: "secondary", size: "sm" })}>{t("next")}<ChevronRight className="h-4 w-4" aria-hidden="true" /></Link>}
              </nav>
            )}
          </>
        ) : (
          <EmptyState className="col-span-full" icon={<Newspaper />} title={t("emptyTitle")} body={t(hasAi(site) ? "emptyBody" : "emptyBodyNoAi")} action={<AskAiButton label={t("emptyCta")} />} />
        )}
      </div>
    </section>
  );
}
