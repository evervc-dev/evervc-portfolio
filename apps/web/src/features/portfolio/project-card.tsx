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

/**
 * Tarjeta de proyecto: la portada queda limpia (solo el estado) y el título va debajo, sobre la superficie.
 * Así se lee igual con cualquier foto y en cualquier ancho. h-full + mt-auto: las tarjetas de una fila miden lo mismo.
 */
export async function ProjectCard({ project, wide }: { project: Project; wide?: boolean }) {
  const t = await getTranslations("projects");
  return (
    <article className={cn("group card lift relative flex h-full flex-col overflow-hidden", wide && "md:grid md:grid-cols-2")}>
      <div className={cn("relative aspect-[16/10] shrink-0 overflow-hidden border-b border-line bg-surface-2", wide && "md:aspect-auto md:min-h-[340px] md:border-r md:border-b-0")}>
        {project.coverImageUrl ? (
          <SmartImage src={project.coverImageUrl} alt="" fill sizes={wide ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 50vw, (min-width: 768px) 50vw, 100vw"} className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        ) : (
          <div className="bg-dots absolute inset-0 grid place-items-center">
            <LogoMark className="h-20 w-20 opacity-80" title="" />
          </div>
        )}
        <div className="absolute top-4 left-4"><StatusBadge health={project.health} /></div>
      </div>
      <div className={cn("flex flex-1 flex-col gap-4 p-6", wide && "md:justify-center md:p-10")}>
        <div className="space-y-1.5">
          {project.category && <p className="font-mono text-xs uppercase tracking-widest text-muted">{project.category}</p>}
          <h3 className={cn("text-xl font-semibold tracking-tight text-balance", wide && "md:text-2xl")}>
            <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">{project.title}</Link>
          </h3>
        </div>
        <p className={cn("text-[15px] leading-relaxed text-muted", wide ? "md:text-lg" : "line-clamp-3")}>{project.summary}</p>
        <div className="relative z-10 mt-auto flex items-center justify-between gap-3 pt-1">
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
