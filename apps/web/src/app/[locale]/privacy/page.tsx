import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { i18nEnabled } from "@/i18n/routing";
import { api } from "@/lib/api";
import { hasAi } from "@/lib/site";
import { Markdown } from "@/features/blog/markdown";
import { defaultPrivacyMd, fillPrivacy } from "@/features/legal/privacy";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return { title: t("title"), description: t("description"), alternates: { canonical: `/${locale}/privacy`, ...(i18nEnabled && { languages: { es: "/es/privacy", en: "/en/privacy" } }) } };
}

/** Aviso de privacidad: el texto del panel (Ajustes del sitio) o, si está vacío, el aviso por defecto. */
export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [site, data] = await Promise.all([api.site(locale), api.portfolio(locale)]);
  const t = await getTranslations("privacy");
  const profile = data?.profile;
  const name = profile?.fullName || site?.siteName || "evervc.dev";
  const source = fillPrivacy(site?.privacyMd?.trim() || defaultPrivacyMd(locale, hasAi(site)), { name, email: profile?.contactEmail }, locale);

  return (
    <article className="section">
      <div className="container-grid gap-y-6">
        <header className="col-span-full mb-8 max-w-2xl space-y-3 md:mb-10">
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-[42px] md:leading-[1.1]">{t("title")}</h1>
          <p className="text-lg leading-relaxed text-muted">{t("description")}</p>
        </header>
        <div className="col-span-full lg:col-span-8">
          <div className="prose max-w-none dark:prose-invert prose-headings:tracking-tight prose-a:text-primary prose-h2:mt-10 prose-h2:text-xl [&>h2:first-child]:mt-0">
            <Markdown source={source} />
          </div>
        </div>
      </div>
    </article>
  );
}
