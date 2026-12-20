import { Mail, MapPin } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { GithubIcon } from "@/components/brand/social-icons";
import { LogoMark } from "@/components/brand/logo";
import { SocialLinks } from "@/components/brand/social-links";
import { SeasonalToggle } from "@/features/seasonal/seasonal";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { DEFAULT_SOURCE_URL } from "@/lib/site";
import pkg from "../../../package.json";

/** Footer en tres columnas (marca · navegación · contacto) + franja legal. Datos del perfil del panel. */
export async function Footer() {
  const locale = await getLocale();
  const [t, nav, data, site] = await Promise.all([getTranslations("footer"), getTranslations("nav"), api.portfolio(locale), api.site(locale)]);
  const profile = data?.profile;
  const name = profile?.fullName ?? "evervc.dev";
  const links = [
    { href: "/#about", label: nav("about") },
    { href: "/projects", label: nav("projects") },
    { href: "/blog", label: nav("blog") },
    { href: "/#contact", label: nav("contact") },
  ];
  return (
    <footer className="border-t border-line bg-chrome">
      <div className="container-grid gap-y-10 py-14">
        <div className="col-span-4 space-y-4 md:col-span-8 lg:col-span-5">
          <div className="flex items-center gap-3">
            <LogoMark className="h-8 w-8" />
            <div className="leading-tight">
              <p className="font-medium">{name}</p>
              {profile?.role && <p className="font-mono text-xs text-muted">{profile.role}</p>}
            </div>
          </div>
          {profile?.bio && <p className="max-w-sm text-sm leading-relaxed text-muted">{profile.bio}</p>}
        </div>

        <nav aria-labelledby="footer-nav" className="col-span-4 md:col-span-3 lg:col-span-3">
          <h2 id="footer-nav" className="eyebrow mb-4">{t("navigation")}</h2>
          <ul className="space-y-2.5 text-sm">
            {links.map((l) => <li key={l.href}><Link href={l.href} className="text-muted transition-colors hover:text-fg">{l.label}</Link></li>)}
            <li><a href={`/${locale}/blog/rss.xml`} className="text-muted transition-colors hover:text-fg">{t("rss")}</a></li>
          </ul>
        </nav>

        <div className="col-span-4 space-y-4 md:col-span-5 lg:col-span-4">
          <h2 className="eyebrow">{t("contact")}</h2>
          <ul className="space-y-2.5 text-sm">
            {profile?.contactEmail && (
              <li><a href={`mailto:${profile.contactEmail}`} className="inline-flex items-center gap-2 break-all text-muted transition-colors hover:text-fg"><Mail className="h-4 w-4 shrink-0" aria-hidden="true" />{profile.contactEmail}</a></li>
            )}
            {profile?.location && <li className="inline-flex items-center gap-2 text-muted"><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />{profile.location}</li>}
          </ul>
          <SocialLinks socials={profile?.socials} className="-ml-3" itemClassName="h-10 w-10" />
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-5 py-6 text-xs text-muted md:flex-row md:items-center md:justify-between md:px-8">
          <p>{t("rights", { year: new Date().getFullYear(), name })}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>{site?.footerBuilt || t("built")}</span>
            <SeasonalToggle setting={site?.seasonalEffect} />
            <Link href="/privacy" className="hover:text-fg">{t("privacy")}</Link>
            <a href={site?.sourceUrl || DEFAULT_SOURCE_URL} className="inline-flex items-center gap-1.5 hover:text-fg" target="_blank" rel="noreferrer">
              <GithubIcon className="h-3.5 w-3.5" aria-hidden="true" />{t("source")}
            </a>
            <span className="font-mono">{t("version", { version: pkg.version })}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
