import { Fragment, type ReactNode } from "react";
import { ArrowRight, Award, Languages, Mail, MapPin } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { hasAi, sectionOrder, type SectionKey } from "@/lib/site";
import { env } from "@/lib/env";
import { cn } from "@/lib/cn";
import { formatMonthYear } from "@/lib/format";
import { nameParts } from "@/lib/names";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Stepper } from "@/components/ui/stepper";
import { SocialLinks, safeUrl } from "@/components/brand/social-links";
import { HeroActions } from "@/features/portfolio/hero-actions";
import { ProjectCard } from "@/features/portfolio/project-card";
import { SectionHeader } from "@/features/portfolio/section-header";
import { StackSection } from "@/features/portfolio/stack-section";
import { EducationList } from "@/features/portfolio/education-list";
import { RecommendationsSection } from "@/features/portfolio/recommendations-section";
import { PostCard } from "@/features/blog/post-card";
import { CopyEmailButton, CvButton } from "@/features/portfolio/contact-actions";
import { ContactForm } from "@/features/contact/contact-form";
import { HashScroll } from "@/components/layout/hash-scroll";
import { CopyButton } from "@/components/ui/copy-button";

export const revalidate = 300;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [data, posts, site] = await Promise.all([api.portfolio(locale), api.posts(locale, { size: 3 }), api.site(locale)]);
  const t = await getTranslations();
  const profile = data?.profile;
  const { first } = nameParts(profile?.fullName);
  const cvUrl = safeUrl(profile?.cvUrl);
  const avatar = safeUrl(profile?.avatarUrl);

  // Solo se muestran las secciones con contenido: un aviso de "sección vacía" se lee como sitio sin terminar.
  const has = {
    about: !!(profile?.about || profile?.highlights?.length || avatar),
    projects: !!data?.featuredProjects.length,
    stack: !!data?.skills.length,
    experience: !!(data?.experience.length || data?.certifications.length || data?.education?.length),
    recommendations: !!data?.recommendations?.length,
    blog: !!posts?.items.length,
  };
  // Orden y visibilidad: los del panel (Ajustes del sitio); sin ajustes, el orden por defecto
  const order = sectionOrder(site?.sections).filter((k) => has[k]);
  // Textos: el del panel si se personalizó; si no, el de los mensajes
  const text = (k: SectionKey | "contact", part: "title" | "subtitle", fallback: string) => site?.texts?.[k]?.[part] || fallback;
  const education = data?.education ?? [];
  const languages = profile?.languages ?? [];
  const num = (k: SectionKey | "contact") => String((k === "contact" ? order.length : order.indexOf(k)) + 1).padStart(2, "0");
  const eyebrow = (k: SectionKey | "contact", label: string) => `${num(k)} · ${label}`;

  // Datos estructurados (schema.org/Person): nombre, puesto, foto y perfiles para buscadores.
  const personLd = profile && {
    "@context": "https://schema.org", "@type": "Person", name: profile.fullName, jobTitle: profile.role || undefined,
    url: env.siteUrl, image: avatar ?? undefined, email: profile.contactEmail ? `mailto:${profile.contactEmail}` : undefined,
    address: profile.location ? { "@type": "PostalAddress", addressLocality: profile.location } : undefined,
    sameAs: Object.values(profile.socials ?? {}).map(safeUrl).filter(Boolean),
  };

  // Cada sección se pinta en el orden de los ajustes del sitio (las ocultas o sin contenido no aparecen)
  const blocks: Record<SectionKey, () => ReactNode> = {
    /* SOBRE MÍ: foto, historia, datos destacados y CV */
    about: () => has.about && profile && (
        <section id="about" className="section" aria-labelledby="about-title">
          <div className="container-grid gap-y-10">
            {avatar && (
              <div className="reveal col-span-4 md:col-span-4 lg:col-span-4 lg:self-center">
                {/* En escritorio la foto mantiene su tamaño (no se agranda ni se recorta) y se centra en vertical respecto
                    al texto: si el texto crece, solo aumenta el espacio arriba y abajo de la foto */}
                <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface">
                  <SmartImage src={avatar} alt={t("about.photoAlt", { name: profile.fullName })} fill sizes="(min-width: 1024px) 30vw, (min-width: 768px) 50vw, 100vw" className="object-cover object-top" />
                </div>
              </div>
            )}
            <div className={avatar ? "reveal col-span-4 space-y-8 md:col-span-4 lg:col-span-7 lg:col-start-6" : "reveal col-span-full max-w-3xl space-y-8"}>
              <div className="space-y-3">
                <p className="eyebrow">{eyebrow("about", t("about.eyebrow"))}</p>
                <h2 id="about-title" className="text-3xl font-semibold tracking-tight text-balance md:text-[42px] md:leading-[1.1]">{site?.texts?.about?.title ? site.texts.about.title.replaceAll("{name}", first) : t("about.title", { name: first })}</h2>
                {(profile.role || profile.location || languages.length > 0) && (
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-sm text-muted">
                    {profile.role && <span>{profile.role}</span>}
                    {profile.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only">{t("about.location")}: </span>{profile.location}</span>}
                    {languages.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Languages className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only">{t("about.languages")}: </span>
                        {languages.map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(" · ")}
                      </span>
                    )}
                  </p>
                )}
              </div>
              {profile.about && (
                <div className="space-y-4 text-lg leading-relaxed text-muted">
                  {profile.about.split(/\n\s*\n/).map((p, i) => <p key={i}>{p.trim()}</p>)}
                </div>
              )}
              {profile.highlights.length > 0 && (
                <dl className={profile.highlights.length % 3 === 0 ? "grid grid-cols-2 gap-4 sm:grid-cols-3" : "grid grid-cols-2 gap-4"}>
                  {profile.highlights.map((h) => (
                    <div key={h.label} className="rounded-[var(--radius-md)] border border-line bg-surface p-4">
                      <dt className="sr-only">{h.label}</dt>
                      <dd className="m-0 font-mono text-2xl font-semibold text-primary">{h.value}</dd>
                      <dd className="m-0 mt-1 text-sm leading-snug text-muted">{h.label}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="flex flex-wrap items-center gap-3">
                {cvUrl && <CvButton cvUrl={cvUrl} />}
                <SocialLinks socials={profile.socials} />
              </div>
            </div>
          </div>
        </section>
    ),
    /* PROYECTOS */
    projects: () => has.projects && data && (
        <section id="projects" className="section" aria-labelledby="projects-title">
          <div className="container-grid gap-y-6">
            <SectionHeader id="projects-title" eyebrow={eyebrow("projects", t("projects.eyebrow"))} title={text("projects", "title", t("projects.title"))}
              action={<Link href="/projects" className={buttonStyles({ variant: "ghost" })}>{t("projects.all")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>} />
            {data.featuredProjects.length === 1 ? (
              <div className="reveal col-span-full"><ProjectCard project={data.featuredProjects[0]!} wide /></div>
            ) : data.featuredProjects.map((p) => (
              // Columnas iguales: 2 o 4 proyectos van de dos en dos; 3 o más impares, de tres en tres en escritorio
              <div key={p.slug} className={cn("reveal col-span-4 md:col-span-4", data.featuredProjects.length % 2 === 0 ? "lg:col-span-6" : "lg:col-span-4")}>
                <ProjectCard project={p} />
              </div>
            ))}
          </div>
        </section>
    ),
    /* STACK */
    stack: () => has.stack && data && (
        <section id="stack" className="section" aria-labelledby="stack-title">
          <div className="container-grid gap-y-6">
            <SectionHeader id="stack-title" eyebrow={eyebrow("stack", t("stack.eyebrow"))} title={text("stack", "title", t("stack.title"))} />
            <div className="col-span-full"><StackSection skills={data.skills} /></div>
          </div>
        </section>
    ),
    /* EXPERIENCIA + CERTIFICACIONES */
    experience: () => has.experience && data && (
        <section id="experience" className="section" aria-labelledby="experience-title">
          <div className="container-grid gap-y-6">
            <SectionHeader id="experience-title" eyebrow={eyebrow("experience", t("experience.eyebrow"))} title={text("experience", "title", t("experience.title"))} />
            {(data.experience.length > 0 || education.length > 0) && (
              <div className="col-span-4 space-y-12 md:col-span-8 lg:col-span-7">
                {data.experience.length > 0 && (
                  <Stepper orientation="vertical" label={t("experience.title")} current={0} steps={data.experience.map((e) => ({
                    title: `${e.role} · ${e.company}`,
                    // El tipo solo se indica si no es un empleo (prácticas, freelance, voluntariado…): es el caso que necesita contexto
                    meta: [e.kind && e.kind !== "JOB" ? t(`experience.kinds.${e.kind}`) : "",
                      `${formatMonthYear(e.startDate, locale)} — ${e.endDate ? formatMonthYear(e.endDate, locale) : t("experience.present")}`].filter(Boolean).join(" · "),
                    description: e.description,
                  }))} />
                )}
                {education.length > 0 && <EducationList items={education} locale={locale} />}
              </div>
            )}
            {data.certifications.length > 0 && (
              <aside id="certifications" className={data.experience.length || education.length ? "col-span-4 mt-6 md:col-span-8 lg:col-span-4 lg:col-start-9 lg:mt-0" : "col-span-full"} aria-labelledby="certs-title">
                <h3 id="certs-title" className="eyebrow mb-5">{t("experience.certifications")}</h3>
                <ul className={data.experience.length || education.length ? "space-y-6" : "grid gap-6 md:grid-cols-2 lg:grid-cols-3"}>
                  {data.certifications.map((c) => (
                    <li key={c.name} className="flex items-start gap-3">
                      <Award className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-medium">{c.name}</p>
                        <p className="text-sm text-muted">{c.issuer}{c.issuedOn ? ` · ${formatMonthYear(c.issuedOn, locale)}` : ""}</p>
                        {(safeUrl(c.credentialUrl) || c.credentialId) && (
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                            {safeUrl(c.credentialUrl) && <a href={safeUrl(c.credentialUrl)!} target="_blank" rel="noreferrer" className="text-primary hover:underline">{t("experience.credential")}</a>}
                            {c.credentialId && (
                              <span className="inline-flex min-w-0 items-center gap-1.5 text-muted">
                                {t("experience.credentialId")}: <code className="truncate font-mono text-xs text-fg">{c.credentialId}</code>
                                <CopyButton text={c.credentialId} label={t("experience.copyCredentialId")} className="h-7 w-7 shrink-0" />
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>
        </section>
    ),
    /* RECOMENDACIONES */
    recommendations: () => has.recommendations && data && (
        <section id="recommendations" className="section" aria-labelledby="recommendations-title">
          <div className="container-grid gap-y-6">
            <SectionHeader id="recommendations-title" eyebrow={eyebrow("recommendations", t("recommendations.eyebrow"))} title={text("recommendations", "title", t("recommendations.title"))} />
            <RecommendationsSection items={data.recommendations} />
          </div>
        </section>
    ),
    /* BLOG */
    blog: () => has.blog && posts && (
        <section id="blog" className="section" aria-labelledby="blog-title">
          <div className="container-grid gap-y-6">
            <SectionHeader id="blog-title" eyebrow={eyebrow("blog", t("blog.eyebrow"))} title={text("blog", "title", t("blog.title"))}
              action={<Link href="/blog" className={buttonStyles({ variant: "ghost" })}>{t("blog.all")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>} />
            {posts.items.map((p) => <div key={p.slug} className="reveal col-span-4 md:col-span-4 lg:col-span-4"><PostCard post={p} /></div>)}
          </div>
        </section>
    ),
  };

  return (
    <>
      <HashScroll />
      {personLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd).replace(/</g, "\\u003c") }} />}

      {/* HERO: un foco (el titular) y un CTA primario. Arriba, quién eres.
          Poco padding inferior: la sección siguiente ya trae el suyo (.section) y sumados dejaban un hueco. */}
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
        <div className="container-grid pt-12 pb-2 md:pt-28 md:pb-16">
          <div className="aurora" aria-hidden="true" />
          <div className="col-span-4 hero-in space-y-8 md:col-span-8 lg:col-span-9">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              {profile?.fullName && (
                <p className="flex items-center gap-3">
                  {avatar && <SmartImage src={avatar} alt="" width={40} height={40} className="h-10 w-10 rounded-full border border-line object-cover object-top" priority />}
                  <span className="leading-tight">
                    <span className="block font-medium">{profile.fullName}</span>
                    {profile.role && <span className="block font-mono text-xs text-muted">{profile.role}</span>}
                  </span>
                </p>
              )}
              <Badge tone={profile?.availableForWork === false ? "neutral" : "success"} dot pulse={profile?.availableForWork !== false}>
                {profile?.availableForWork === false ? site?.unavailableLabel || t("hero.unavailable") : site?.availableLabel || t("hero.available")}
              </Badge>
            </div>
            <h1 id="hero-title" className="text-[42px] leading-[1.04] font-semibold tracking-tight text-balance md:text-6xl lg:text-[76px]">
              {profile?.headline ?? t("meta.title")}<span className="cursor" aria-hidden="true" />
            </h1>
            {profile?.bio && <p className="max-w-2xl text-lg leading-relaxed text-muted md:text-xl">{profile.bio}</p>}
            <HeroActions href={has.projects ? "/#projects" : "/projects"} />
          </div>
        </div>
      </section>

      {order.map((k) => <Fragment key={k}>{blocks[k]()}</Fragment>)}

      {/* CONTACTO: el formulario es el CTA; correo y redes quedan como alternativas */}
      <section id="contact" className="section" aria-labelledby="contact-title">
        <div className="container-grid gap-y-10">
          <div className="reveal col-span-4 space-y-8 md:col-span-8 lg:col-span-5">
            <div className="space-y-4">
              <p className="eyebrow">{eyebrow("contact", t("contact.eyebrow"))}</p>
              <h2 id="contact-title" className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">{text("contact", "title", t("contact.title"))}</h2>
              <p className="max-w-xl text-lg leading-relaxed text-muted">{text("contact", "subtitle", t(hasAi(site) ? "contact.body" : "contact.bodyNoAi"))}</p>
            </div>
            <div className="space-y-3">
              {profile?.contactEmail && (
                <div className="flex items-center gap-1">
                  <a href={`mailto:${profile.contactEmail}`} className="inline-flex min-h-11 items-center gap-2 break-all text-muted transition-colors hover:text-fg">
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />{profile.contactEmail}
                  </a>
                  <CopyEmailButton email={profile.contactEmail} label={t("contact.copy")} done={t("contact.copied")} />
                </div>
              )}
              <SocialLinks socials={profile?.socials} className="-ml-3" />
            </div>
          </div>
          <div className="reveal col-span-4 md:col-span-8 lg:col-span-6 lg:col-start-7">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
