import { ArrowRight, Award, FolderGit2, Mail, Newspaper, Sparkles } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Stepper } from "@/components/ui/stepper";
import { GithubIcon, LinkedinIcon } from "@/components/brand/social-icons";
import { HeroActions } from "@/features/portfolio/hero-actions";
import { HeroConsole } from "@/features/portfolio/hero-console";
import { ProjectCard } from "@/features/portfolio/project-card";
import { SectionHeader } from "@/features/portfolio/section-header";
import { StackSection } from "@/features/portfolio/stack-section";
import { PostCard } from "@/features/blog/post-card";
import { AskAiButton, CopyEmailButton } from "@/features/portfolio/contact-actions";
import pkg from "../../../package.json";

export const revalidate = 300;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [data, posts] = await Promise.all([api.portfolio(locale), api.posts(locale, { size: 3 })]);
  const t = await getTranslations();
  const profile = data?.profile;

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden" aria-labelledby="hero-title">
        <div className="bg-dots pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px]" aria-hidden="true" />
        <div className="container-grid items-center gap-y-16 pt-16 pb-24 md:pt-24 md:pb-32 lg:pt-32">
          <div className="col-span-4 space-y-8 md:col-span-8 lg:col-span-7">
            <Badge tone={profile?.availableForWork === false ? "neutral" : "success"} dot pulse={profile?.availableForWork !== false}>
              {profile?.availableForWork === false ? t("hero.unavailable") : t("hero.available")}
            </Badge>
            <div className="space-y-5">
              <p className="font-mono text-sm text-muted">{profile?.fullName ?? "Ever"} — {profile?.location}</p>
              <h1 id="hero-title" className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance md:text-6xl lg:text-[68px]">
                {profile?.headline ?? t("meta.title")}
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-muted">{profile?.bio}</p>
            </div>
            <HeroActions cvUrl={profile?.cvUrl ?? ""} />
          </div>
          <div className="col-span-4 md:col-span-6 md:col-start-2 lg:col-span-5 lg:col-start-8">
            <HeroConsole version={pkg.version} />
          </div>
        </div>
      </section>

      {/* PROYECTOS */}
      <section id="projects" className="section border-t border-line" aria-labelledby="projects-title">
        <div className="container-grid">
          <SectionHeader id="projects-title" eyebrow={t("projects.eyebrow")} title={t("projects.title")}
            action={<Link href="/projects" className={buttonStyles({ variant: "ghost" })}>{t("projects.all")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>} />
          {data?.featuredProjects.length ? (
            data.featuredProjects.length === 1 ? (
              <div className="col-span-full"><ProjectCard project={data.featuredProjects[0]!} wide /></div>
            ) : data.featuredProjects.map((p, i) => (
              <div key={p.slug} className={i === 0 ? "col-span-4 md:col-span-8 lg:col-span-7" : "col-span-4 md:col-span-4 lg:col-span-5"}>
                <ProjectCard project={p} large={i === 0} />
              </div>
            ))
          ) : (
            <EmptyState className="col-span-full" icon={<FolderGit2 />} title={t("projects.emptyTitle")} body={t("projects.emptyBody")} />
          )}
        </div>
      </section>

      {/* STACK */}
      <section id="stack" className="section border-t border-line bg-surface/40" aria-labelledby="stack-title">
        <div className="container-grid">
          <SectionHeader id="stack-title" eyebrow={t("stack.eyebrow")} title={t("stack.title")} />
          <div className="col-span-full"><StackSection skills={data?.skills ?? []} /></div>
        </div>
      </section>

      {/* EXPERIENCIA + CERTIFICACIONES */}
      <section id="experience" className="section border-t border-line" aria-labelledby="experience-title">
        <div className="container-grid gap-y-16">
          <SectionHeader id="experience-title" eyebrow={t("experience.eyebrow")} title={t("experience.title")} />
          <div className="col-span-4 md:col-span-8 lg:col-span-7">
            {data?.experience.length ? (
              <Stepper orientation="vertical" current={0} steps={data.experience.map((e) => ({
                title: `${e.role} · ${e.company}`,
                meta: `${formatDate(e.startDate, locale, { month: "short", year: "numeric" })} — ${e.endDate ? formatDate(e.endDate, locale, { month: "short", year: "numeric" }) : t("experience.present")}`,
                description: e.description,
              }))} />
            ) : (
              <EmptyState icon={<Sparkles />} title={t("experience.emptyTitle")} body={t("experience.emptyBody")} />
            )}
          </div>
          <aside className="col-span-4 md:col-span-8 lg:col-span-4 lg:col-start-9" aria-labelledby="certs-title">
            <h3 id="certs-title" className="eyebrow mb-5">{t("experience.certifications")}</h3>
            {data?.certifications.length ? (
              <ul className="space-y-3">
                {data.certifications.map((c) => (
                  <li key={c.name} className="card flex items-start gap-3 p-4">
                    <Award className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-sm text-muted">{c.issuer}{c.issuedOn ? ` · ${formatDate(c.issuedOn, locale, { year: "numeric", month: "short" })}` : ""}</p>
                      {c.credentialUrl && <a href={c.credentialUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm text-primary hover:underline">{t("experience.credential")}</a>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<Award />} title={t("experience.emptyTitle")} />
            )}
          </aside>
        </div>
      </section>

      {/* BLOG */}
      <section id="blog" className="section border-t border-line bg-surface/40" aria-labelledby="blog-title">
        <div className="container-grid">
          <SectionHeader id="blog-title" eyebrow={t("blog.eyebrow")} title={t("blog.title")}
            action={posts?.items.length ? <Link href="/blog" className={buttonStyles({ variant: "ghost" })}>{t("blog.all")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link> : undefined} />
          {posts?.items.length ? (
            posts.items.map((p) => <div key={p.slug} className="col-span-4 md:col-span-4 lg:col-span-4"><PostCard post={p} /></div>)
          ) : (
            <EmptyState className="col-span-full" icon={<Newspaper />} title={t("blog.emptyTitle")} body={t("blog.emptyBody")} action={<AskAiButton label={t("blog.emptyCta")} />} />
          )}
        </div>
      </section>

      {/* CONTACTO */}
      <section id="contact" className="section border-t border-line" aria-labelledby="contact-title">
        <div className="container-grid">
          <div className="col-span-full flex flex-col items-start gap-8 rounded-[var(--radius-lg)] border border-line bg-gradient-to-br from-primary/12 via-surface to-surface p-8 md:p-14 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl space-y-4">
              <p className="eyebrow">{t("contact.eyebrow")}</p>
              <h2 id="contact-title" className="text-3xl font-semibold tracking-tight md:text-5xl">{t("contact.title")}</h2>
              <p className="text-lg text-muted">{t("contact.body")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {profile?.contactEmail && (
                <>
                  <a href={`mailto:${profile.contactEmail}`} className={buttonStyles({ variant: "secondary", size: "lg" })}><Mail className="h-4 w-4" aria-hidden="true" />{t("contact.email")}</a>
                  <CopyEmailButton email={profile.contactEmail} label={t("contact.copy")} done={t("contact.copied")} />
                </>
              )}
              {profile?.socials?.github && <a href={profile.socials.github} target="_blank" rel="noreferrer" aria-label="GitHub" className={buttonStyles({ variant: "ghost", size: "icon" })}><GithubIcon className="h-5 w-5" /></a>}
              {profile?.socials?.linkedin && <a href={profile.socials.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className={buttonStyles({ variant: "ghost", size: "icon" })}><LinkedinIcon className="h-5 w-5" /></a>}
              <AskAiButton label={t("hero.ask")} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
