import { FolderGit2 } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { api } from "@/lib/api";
import { EmptyState } from "@/components/ui/empty-state";
import { ProjectCard } from "@/features/portfolio/project-card";
import { i18nEnabled } from "@/i18n/routing";
import { SectionHeader } from "@/features/portfolio/section-header";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return { title: t("projects"), alternates: { canonical: `/${locale}/projects`, ...(i18nEnabled && { languages: { es: "/es/projects", en: "/en/projects" } }) } };
}

export default async function ProjectsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("projects");
  const projects = (await api.projects(locale)) ?? [];
  return (
    <section className="section">
      <div className="container-grid gap-y-6">
        <SectionHeader as="h1" eyebrow={t("pageEyebrow")} title={t("title")} />
        {projects.length ? projects.map((p) => (
          <div key={p.slug} className="reveal col-span-4 md:col-span-4 lg:col-span-6"><ProjectCard project={p} /></div>
        )) : <EmptyState className="col-span-full" icon={<FolderGit2 />} title={t("emptyTitle")} body={t("emptyBody")} />}
      </div>
    </section>
  );
}
