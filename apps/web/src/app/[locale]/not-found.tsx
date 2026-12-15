import { ArrowLeft, FolderGit2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonStyles } from "@/components/ui/button";
import { AskAiButton } from "@/features/portfolio/contact-actions";

/** 404 con la marca: el header y el footer siguen ahí, y tres salidas claras. */
export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <section className="relative isolate overflow-hidden" aria-labelledby="nf-title">
      <div className="aurora" aria-hidden="true" />
      <div className="container-grid py-28 md:py-40">
        <div className="col-span-full flex flex-col items-center gap-6 text-center">
          <p className="font-mono text-sm text-muted" aria-hidden="true">$ cd <span className="text-fg">{"<ruta>"}</span> → <span className="text-danger">no such file or directory</span></p>
          <p className="font-mono text-7xl font-bold text-primary md:text-8xl">404<span className="cursor" aria-hidden="true" /></p>
          <h1 id="nf-title" className="text-3xl font-semibold text-balance md:text-4xl">{t("title")}</h1>
          <p className="max-w-md text-muted">{t("body")}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/" className={buttonStyles({ variant: "primary", size: "lg" })}><ArrowLeft className="h-4 w-4" aria-hidden="true" />{t("home")}</Link>
            <Link href="/projects" className={buttonStyles({ variant: "secondary", size: "lg" })}><FolderGit2 className="h-4 w-4" aria-hidden="true" />{t("projects")}</Link>
            <AskAiButton label={t("ask")} />
          </div>
        </div>
      </div>
    </section>
  );
}
