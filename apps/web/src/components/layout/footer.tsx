import { GithubIcon } from "@/components/brand/social-icons";
import { getTranslations } from "next-intl/server";
import { LogoMark } from "@/components/brand/logo";
import pkg from "../../../package.json";

export async function Footer() {
  const t = await getTranslations("footer");
  return (
    <footer className="border-t border-line">
      <div className="container-grid items-center gap-y-6 py-10">
        <div className="col-span-4 flex items-center gap-3 md:col-span-5 lg:col-span-8">
          <LogoMark className="h-7 w-7" />
          <p className="text-sm text-muted">{t("built")}</p>
        </div>
        <div className="col-span-4 flex items-center gap-4 md:col-span-3 md:justify-end lg:col-span-4">
          <a href="https://github.com/evervc-dev/evervc-portfolio" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg" target="_blank" rel="noreferrer">
            <GithubIcon className="h-4 w-4" aria-hidden="true" />{t("source")}
          </a>
          <span className="font-mono text-xs text-muted">{t("version", { version: pkg.version })}</span>
        </div>
      </div>
    </footer>
  );
}
