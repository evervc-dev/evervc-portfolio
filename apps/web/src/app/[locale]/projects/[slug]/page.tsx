import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { GithubIcon } from "@/components/brand/social-icons";
import { Markdown } from "@/features/blog/markdown";
import { i18nEnabled } from "@/i18n/routing";
import { StatusBadge } from "@/features/portfolio/status-badge";

export const revalidate = 300;

/** ISR bajo demanda: nada se prerenderiza en el build, cada página se genera en su primera visita y se cachea. */
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await api.project(slug, locale);
  if (!p) return {};
  return { title: p.title, description: p.summary, alternates: { canonical: `/${locale}/projects/${slug}`, ...(i18nEnabled && { languages: { es: `/es/projects/${slug}`, en: `/en/projects/${slug}` } }) } };
}

export default async function ProjectPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [p, t] = await Promise.all([api.project(slug, locale), getTranslations("projects")]);
  if (!p) notFound();
  return (
    <article>
      <header className="relative isolate overflow-hidden border-b border-line">
        {p.coverImageUrl && <SmartImage src={p.coverImageUrl} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />}
        {/* Overlay oscuro para que el texto se lea sobre la foto */}
        <div className={p.coverImageUrl ? "absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/60 to-black/40" : "bg-dots absolute inset-0 -z-10"} aria-hidden="true" />
        <div className={`container-grid gap-y-6 py-20 md:py-28 ${p.coverImageUrl ? "text-white" : ""}`}>
          <div className="col-span-full"><Link href="/projects" className="inline-flex items-center gap-2 text-sm opacity-80 hover:opacity-100"><ArrowLeft className="h-4 w-4" aria-hidden="true" />{t("back")}</Link></div>
          <div className="col-span-4 space-y-5 md:col-span-8 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3"><StatusBadge health={p.health} /><span className="font-mono text-xs uppercase tracking-widest opacity-75">{p.category}</span></div>
            <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-6xl">{p.title}</h1>
            <p className="max-w-2xl text-lg opacity-85">{p.summary}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noreferrer" className={buttonStyles({ variant: "primary" })}>{t("demo")}<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>}
              {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" className={buttonStyles({ variant: "secondary" })}><GithubIcon className="h-4 w-4" />{t("code")}</a>}
            </div>
          </div>
        </div>
      </header>
      <div className="container-grid gap-y-12 py-20">
        <div className="col-span-4 space-y-14 md:col-span-8 lg:col-span-8">
          {p.architectureMd && <section><h2 className="eyebrow mb-4">{t("architecture")}</h2><div className="prose max-w-none dark:prose-invert prose-headings:tracking-tight"><Markdown source={p.architectureMd} /></div></section>}
          {p.challengesMd && <section><h2 className="eyebrow mb-4">{t("challenges")}</h2><div className="prose max-w-none dark:prose-invert"><Markdown source={p.challengesMd} /></div></section>}
        </div>
        <aside className="col-span-4 md:col-span-8 lg:col-span-3 lg:col-start-10">
          <div className="card sticky top-24 space-y-4 p-5">
            <h2 className="eyebrow">{t("stack")}</h2>
            <div className="flex flex-wrap gap-1.5">{p.techStack.map((s) => <Badge key={s} tone="brand">{s}</Badge>)}</div>
            <p className="font-mono text-xs text-muted">{t("updated", { date: formatDate(p.updatedAt, locale) })}</p>
          </div>
        </aside>
      </div>
    </article>
  );
}
