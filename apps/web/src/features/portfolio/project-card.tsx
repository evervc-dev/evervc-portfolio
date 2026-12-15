import { ArrowUpRight } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { GithubIcon } from "@/components/brand/social-icons";
import { LogoMark } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { ProjectCard as Project } from "@/lib/types";
import { StatusBadge } from "./status-badge";

/** Tarjeta con portada a sangre: el degradado oscuro garantiza contraste del texto sobre cualquier foto. */
export async function ProjectCard({ project, large, wide }: { project: Project; large?: boolean; wide?: boolean }) {
  const t = await getTranslations("projects");
  return (
    <article className={cn("group card lift relative flex flex-col overflow-hidden", large && "md:min-h-[480px]", wide && "md:grid md:grid-cols-2")}>
      <div className={cn("relative overflow-hidden bg-surface-2", large ? "aspect-[16/10] md:aspect-auto md:flex-1" : wide ? "aspect-[16/10] md:aspect-auto md:min-h-[380px]" : "aspect-[16/10]")}>
        {project.coverImageUrl ? (
          <SmartImage src={project.coverImageUrl} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        ) : (
          <div className="bg-dots absolute inset-0 grid place-items-center">
            <LogoMark className="h-20 w-20 opacity-80" title="" />
          </div>
        )}
        {/* Overlay oscuro: legibilidad del título sobre la imagen */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" aria-hidden="true" />
        <div className="absolute top-4 left-4"><StatusBadge health={project.health} /></div>
        <div className="absolute inset-x-0 bottom-0 p-6">
          <p className="font-mono text-xs uppercase tracking-widest text-white/70">{project.category}</p>
          <h3 className="mt-1 text-2xl font-semibold text-white">
            <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">{project.title}</Link>
          </h3>
        </div>
      </div>
      <div className={cn("flex flex-col gap-5 p-6", wide && "md:justify-center md:p-10")}>
        <p className={cn("text-[15px] leading-relaxed text-muted", wide ? "md:text-lg" : "line-clamp-3")}>{project.summary}</p>
        <div className="relative z-10 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate font-mono text-xs text-muted">
            {project.techStack.slice(0, 3).join(" · ")}{project.techStack.length > 3 ? ` +${project.techStack.length - 3}` : ""}
          </p>
          <div className="flex gap-1">
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" aria-label={`${t("code")}: ${project.title}`} className={buttonStyles({ variant: "ghost", size: "icon", className: "h-9 w-9" })}>
                <GithubIcon className="h-4 w-4" />
              </a>
            )}
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" aria-label={`${t("demo")}: ${project.title}`} className={buttonStyles({ variant: "ghost", size: "icon", className: "h-9 w-9" })}>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
