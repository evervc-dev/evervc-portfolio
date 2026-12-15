import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/cn";
import { FacebookIcon, GithubIcon, InstagramIcon, LinkedinIcon, XIcon, YoutubeIcon } from "./social-icons";

/** Redes que el panel sabe editar, en el orden en que se muestran (las profesionales primero). */
export const SOCIAL_NETWORKS: { key: string; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; placeholder: string }[] = [
  { key: "linkedin", label: "LinkedIn", Icon: LinkedinIcon, placeholder: "https://www.linkedin.com/in/usuario" },
  { key: "github", label: "GitHub", Icon: GithubIcon, placeholder: "https://github.com/usuario" },
  { key: "x", label: "X", Icon: XIcon, placeholder: "https://x.com/usuario" },
  { key: "youtube", label: "YouTube", Icon: YoutubeIcon, placeholder: "https://www.youtube.com/@canal" },
  { key: "instagram", label: "Instagram", Icon: InstagramIcon, placeholder: "https://www.instagram.com/usuario" },
  { key: "facebook", label: "Facebook", Icon: FacebookIcon, placeholder: "https://www.facebook.com/usuario" },
];

/** Solo URLs http(s): un valor raro guardado en el panel nunca termina como javascript: en un href. */
export const safeUrl = (u?: string | null) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);

/** Fila de íconos de redes con el perfil del panel. Omite las vacías. */
export function SocialLinks({ socials, className, itemClassName }: { socials?: Record<string, string> | null; className?: string; itemClassName?: string }) {
  const items = SOCIAL_NETWORKS.map((n) => ({ ...n, href: safeUrl(socials?.[n.key]) })).filter((n) => n.href);
  if (!items.length) return null;
  return (
    <ul className={cn("flex flex-wrap items-center gap-1", className)}>
      {items.map(({ key, label, Icon, href }) => (
        <li key={key}>
          <a href={href!} target="_blank" rel="noreferrer me" aria-label={label} title={label}
            className={cn("grid h-11 w-11 place-items-center rounded-[var(--radius-md)] text-muted transition-colors hover:bg-surface-2 hover:text-fg", itemClassName)}>
            <Icon className="h-5 w-5" />
          </a>
        </li>
      ))}
    </ul>
  );
}
