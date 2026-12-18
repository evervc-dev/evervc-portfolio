"use client";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { GithubIcon } from "@/components/brand/social-icons";
import { buttonStyles } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";

export interface Repository { label: string; url: string }

/**
 * Botón de código del encabezado: con un repositorio, un botón con su nombre (o «Código»); con varios, un solo botón
 * «Repositorios» que despliega la lista. Así la Demo sigue siendo el único CTA primario.
 */
export function ProjectRepos({ repos }: { repos: Repository[] }) {
  const t = useTranslations("projects");
  if (!repos.length) return null;
  const name = (r: Repository) => r.label || t("code");
  if (repos.length === 1) {
    const r = repos[0]!;
    return <a href={r.url} target="_blank" rel="noreferrer" className={buttonStyles({ variant: "secondary" })}><GithubIcon className="h-4 w-4" />{name(r)}</a>;
  }
  return (
    <Menu label={t("repositories")} align="start"
      items={repos.map((r) => ({ label: name(r), href: r.url, external: true, icon: <GithubIcon className="h-4 w-4" />, onSelect: () => {} }))}
      trigger={(p) => (
        <button type="button" {...p} className={buttonStyles({ variant: "secondary" })}>
          <GithubIcon className="h-4 w-4" />{t("repositories")} ({repos.length})<ChevronDown className="h-4 w-4" aria-hidden="true" />
        </button>
      )} />
  );
}
